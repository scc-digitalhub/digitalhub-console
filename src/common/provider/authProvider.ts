// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import {
    AuthorizationAwareAuthProvider,
    OidcConfiguration,
    UserStoreTypes,
} from '@dslab/ra-auth-oidc';
import { User, UserManager, WebStorageStateStore } from 'oidc-client-ts';
import { useMemo } from 'react';
import {
    Identifier,
    useAuthProvider,
    usePermissions,
    AuthProvider,
    useGetIdentity,
    RaRecord,
} from 'react-admin';

const refreshUser = (provider: AuthProvider, loginUrl: string) => {
    return provider
        .getAuthorization()
        .then(auth => {
            if (!auth) {
                return Promise.reject(new Error('invalid auth'));
            }

            //try call to validate authorization
            const request = new Request(loginUrl, {
                method: 'POST',
                headers: new Headers({
                    'Content-Type': 'application/json',
                    Authorization: auth,
                }),
            });

            return fetch(request);
        })
        .then(response => {
            if (response.status == 401 || response.status == 403) {
                throw new Error('ra.auth.sign_in_error');
            }
            if (response.status < 200 || response.status >= 300) {
                throw new Error(response.statusText);
            }
            return response.json();
        })
        .then(json => {
            const user = {
                username: json['username'],
                authorization: null,
                permissions: json['permissions'],
                updatedAt: Date.now(),
            } as BasicUser;

            sessionStorage.setItem('user', JSON.stringify(user));

            return Promise.resolve(user);
        });
};

/**
 * Login flows published by the issuer (well-known metadata):
 * authorization code = login button + redirect + callback,
 * password = username/password form posted to the token endpoint.
 */
export type LoginFlows = {
    code: boolean;
    password: boolean;
};

export type OidcAwareAuthProvider = AuthorizationAwareAuthProvider & {
    getLoginFlows: () => Promise<LoginFlows>;
};

/**
 * OpenID Connect provider for the core token server, on a single user manager
 * (oidc-client-ts). The login flows are those published by the issuer
 * metadata (well-known):
 * - authorization code: `login()` redirects, `handleCallback()` completes
 * - password: `login({ username, password })` posts to the token endpoint
 * Expired access tokens are renewed with the refresh token, when available.
 */
export const OidcAuthProvider = (
    props: OidcConfiguration & {
        loginUrl: string;
        logoutTo: string;
    }
): OidcAwareAuthProvider => {
    const {
        issuer,
        clientId,
        scope = 'openid',
        loadUserInfo = true,
        store = UserStoreTypes.LocalStorage,
        redirectUrl = `${window.location.origin}/auth-callback`,
        loginUrl,
        logoutTo,
    } = props;

    const userManager = new UserManager({
        authority: issuer,
        client_id: clientId,
        redirect_uri: redirectUrl,
        scope,
        loadUserInfo,
        userStore: new WebStorageStateStore({
            store:
                store === UserStoreTypes.LocalStorage
                    ? window.localStorage
                    : window.sessionStorage,
        }),
        ...(props.issuerUrl && { metadataUrl: props.issuerUrl }),
        ...(props.display && { display: props.display }),
        ...(props.prompt && { prompt: props.prompt }),
        //renewal on demand (see getUser), never on timers
        automaticSilentRenew: false,
    });

    //refresh tokens are single use: share one renewal among concurrent callers
    let pendingRenew: Promise<User | null> | null = null;
    const renew = (): Promise<User | null> => {
        if (!pendingRenew) {
            pendingRenew = userManager
                .signinSilent()
                .catch(() => null)
                .finally(() => {
                    pendingRenew = null;
                });
        }
        return pendingRenew;
    };

    //current user, renewed when the access token is expired
    const getUser = async (): Promise<User | null> => {
        const user = await userManager.getUser();
        if (user && user.expired) {
            return user.refresh_token ? renew() : null;
        }
        return user;
    };

    const provider: OidcAwareAuthProvider = {
        getLoginFlows: async () => {
            const metadata = await userManager.metadataService.getMetadata();
            const grants = metadata.grant_types_supported;
            return {
                code:
                    !!metadata.authorization_endpoint &&
                    (!grants || grants.includes('authorization_code')),
                password: !!grants && grants.includes('password'),
            };
        },
        login: async (params: any) => {
            if (params?.username || params?.password) {
                //password flow: credentials exchanged at the token endpoint
                try {
                    await userManager.signinResourceOwnerCredentials({
                        username: params.username,
                        password: params.password,
                    });
                } catch (e) {
                    throw new Error('ra.auth.sign_in_error');
                }
                await refreshUser(provider, loginUrl);
                return;
            }

            //authorization code flow: redirect, completed in handleCallback
            return userManager.signinRedirect();
        },
        handleCallback: async () => {
            const user = await userManager.signinRedirectCallback();
            await userManager.storeUser(user);
            await refreshUser(provider, loginUrl);
        },
        getAuthorization: async () => {
            const user = await getUser();
            if (!user) {
                throw new Error('missing access token');
            }
            return 'Bearer ' + user.access_token;
        },
        refreshUser: () => refreshUser(provider, loginUrl),
        checkAuth: async () => {
            if (!(await getUser())) {
                throw new Error('ra.auth.auth_check_error');
            }
        },
        checkError: async error => {
            const status = error.status;
            if (status === 401) {
                //the access token may be expired: try once to renew it
                const user = await userManager.getUser();
                if (user?.refresh_token && (await renew())) {
                    return;
                }
                return Promise.reject();
            }
            if (status === 403) {
                return Promise.reject({
                    logoutUser: false,
                    message: 'ra.notification.not_authorized',
                });
            }
        },
        logout: async () => {
            sessionStorage.removeItem('user');
            await userManager.removeUser();
            return logoutTo;
        },
        getIdentity: async () => {
            const u = sessionStorage.getItem('user');
            const user = u
                ? (JSON.parse(u) as BasicUser)
                : await refreshUser(provider, loginUrl);
            return { id: user.username, fullName: user.username, avatar: '' };
        },
        getPermissions: async () => {
            const u = sessionStorage.getItem('user');
            if (!u) {
                throw new Error('missing identity');
            }
            const user = JSON.parse(u) as BasicUser;
            //permissions depend on project shares: refresh them periodically
            if (user.updatedAt && Date.now() - user.updatedAt > 30 * 1000) {
                return refreshUser(provider, loginUrl).then(
                    usr => usr.permissions
                );
            }
            return user.permissions;
        },
    };

    return provider;
};

export const BasicAuthProvider = (props: {
    loginUrl: string;
    logoutTo: string;
}): AuthorizationAwareAuthProvider => {
    const { loginUrl, logoutTo } = props;

    return {
        getAuthorization: () => {
            const u = sessionStorage.getItem('user');
            if (u) {
                const user = JSON.parse(u) as BasicUser;
                return Promise.resolve('Basic ' + user.authorization);
            } else {
                return Promise.reject();
            }
        },
        login: ({ username, password }) => {
            if (username && password) {
                const user = {
                    username: username,
                    authorization: window.btoa(username + ':' + password),
                    permissions: [],
                    updatedAt: Date.now(),
                } as BasicUser;

                //try call to validate authorization
                const request = new Request(loginUrl, {
                    method: 'POST',
                    headers: new Headers({
                        'Content-Type': 'application/json',
                        Authorization: 'Basic ' + user.authorization,
                    }),
                });

                return fetch(request)
                    .then(response => {
                        if (response.status == 401 || response.status == 403) {
                            throw new Error('ra.auth.sign_in_error');
                        }
                        if (response.status < 200 || response.status >= 300) {
                            throw new Error(response.statusText);
                        }
                        return response.json();
                    })
                    .then(json => {
                        user.permissions = json['permissions'];
                        sessionStorage.setItem('user', JSON.stringify(user));
                    });
            } else {
                throw new Error('ra.auth.sign_in_error');
            }
        },

        checkError: error => {
            if (error.status === 401) {
                sessionStorage.removeItem('user');
                return Promise.reject();
            } else if (error.status === 403) {
                return Promise.reject({
                    logoutUser: false,
                    message: 'ra.notification.not_authorized',
                });
            } else {
                return Promise.resolve();
            }
        },
        checkAuth: () => {
            return sessionStorage.getItem('user')
                ? Promise.resolve()
                : Promise.reject();
        },
        logout: () => {
            sessionStorage.removeItem('user');
            return Promise.resolve(logoutTo);
        },
        getIdentity: async () => {
            const u = sessionStorage.getItem('user');
            if (u) {
                const user = JSON.parse(u) as BasicUser;
                const id = user.username;
                const fullName = user.username;
                const avatar = '';

                return Promise.resolve({ id, fullName, avatar });
            } else {
                return Promise.reject(new Error('invalid auth'));
            }
        },
        getPermissions: () => {
            const u = sessionStorage.getItem('user');
            if (u) {
                const user = JSON.parse(u) as BasicUser;
                return Promise.resolve(user.permissions);
            } else {
                return Promise.reject();
            }
        },
    };
};

export type BasicUser = {
    username: string;
    authorization: string | null;
    permissions: string[];
    updatedAt: number;
};

export const useProjectPermissions = (): ProjectPermissionsProvider => {
    const authProvider = useAuthProvider();
    const { permissions } = usePermissions();
    const { data: user } = useGetIdentity();

    const fn = useMemo(() => {
        return {
            hasAccess: (project: Identifier): boolean => {
                if (!authProvider) {
                    return true;
                }

                //check permissions
                const pp = permissions || [];
                const isAdmin = pp.find(p => p == 'ROLE_ADMIN');
                const hasAccess = pp.find(p => p.startsWith(project + ':'));

                return isAdmin || hasAccess;
            },
            isAdmin: (project: Identifier): boolean => {
                if (!authProvider) {
                    return true;
                }

                //check permissions
                const pp = permissions || [];
                return pp.find(
                    p => p == 'ROLE_ADMIN' || p == project + ':ROLE_ADMIN'
                );
            },
            isOwner: (project: RaRecord): boolean => {
                if (!user || !authProvider?.getIdentity) {
                    return true;
                }

                //check username
                return user.id == project['user'];
            },
        };
    }, [authProvider, permissions, user]);

    return { ...fn };
};

export type ProjectPermissionsProvider = {
    hasAccess(project: Identifier): boolean;
    isAdmin(project: Identifier): boolean;
    isOwner(project: RaRecord): boolean;
};
