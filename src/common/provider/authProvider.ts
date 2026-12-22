// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import {
    AuthorizationAwareAuthProvider,
    OidcConfiguration,
    UserStoreTypes,
} from '@dslab/ra-auth-oidc';
import {
    ErrorResponse,
    User,
    UserManager,
    WebStorageStateStore,
} from 'oidc-client-ts';
import { useMemo } from 'react';
import {
    Identifier,
    useAuthProvider,
    usePermissions,
    AuthProvider,
    useGetIdentity,
    RaRecord,
    HttpError,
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
 * Login flows, named after their OAuth2 grants:
 * password = username/password form posted to the token endpoint,
 * auth_code = login button + redirect + callback (authorization code).
 */
export type LoginFlow = 'password' | 'auth_code';

//flows in order of preference: the first published by the issuer is used
const LOGIN_FLOW_PRIORITY: LoginFlow[] = ['auth_code', 'password'];

export type OidcAwareAuthProvider = AuthorizationAwareAuthProvider & {
    //the login flow to use, null when the issuer publishes none
    getLoginFlow: () => Promise<LoginFlow | null>;
};

//seconds before expiry to start renewing (shorter than the token lifetime)
const RENEW_MARGIN = 60;

/**
 * Wrong credentials in a password grant: standard OAuth2 errors, or a 400/401
 * from token servers which do not use the standard error format (ex. core).
 * Network errors and 5xx are not credentials errors.
 */
const isCredentialsError = (e: any): boolean => {
    if (e instanceof ErrorResponse) {
        return e.error === 'invalid_grant' || e.error === 'invalid_client';
    }
    return /\((400|401)\)/.test(e?.message ?? '');
};

/**
 * Refresh token rejected by the token server: final, never retried. Standard
 * invalid_grant, or a 400 from token servers which do not use the standard
 * error format (ex. core: used or expired tokens). Network errors and 5xx are
 * transient.
 */
const isRejectedRefreshToken = (e: any): boolean => {
    if (e instanceof ErrorResponse) {
        return e.error === 'invalid_grant';
    }
    return /\(400\)/.test(e?.message ?? '');
};

/**
 * OpenID Connect provider for the core token server, on a single user manager
 * (oidc-client-ts). The login flow is the first, by priority, published by
 * the issuer metadata (well-known):
 * - auth_code: `login()` redirects, `handleCallback()` completes
 * - password: `login({ username, password })` posts to the token endpoint
 * Access tokens are renewed ahead of expiry with the refresh token, one tab
 * at a time: refresh tokens are rotated and single use.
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
        //renewal on demand (see getUser), never on timers: timers fire in every tab
        automaticSilentRenew: false,
    });

    //remove the stored user and the cached identity
    const clearSession = async () => {
        sessionStorage.removeItem('user');
        await userManager.removeUser();
    };

    //a refresh token rejected by the token server: never retried
    let failedRefreshToken: string | undefined;
    //renewal in progress in this tab, shared among concurrent callers
    let pendingRenew: Promise<User | null> | null = null;

    // One renewal at a time across all tabs (user and refresh token are shared
    // via storage, refresh tokens are single use): the stored user is read
    // again inside the lock, another tab may have renewed it already.
    const renewLocked = async (): Promise<User | null> => {
        const current = await userManager.getUser();
        if (
            !current?.refresh_token ||
            current.refresh_token === failedRefreshToken
        ) {
            return null;
        }
        if ((current.expires_in ?? Infinity) > RENEW_MARGIN) {
            //another tab already renewed
            return current;
        }
        try {
            return await userManager.signinSilent();
        } catch (e) {
            //only a rejected token is final: network errors and 5xx are
            //transient, the renewal is tried again on the next call
            if (isRejectedRefreshToken(e)) {
                failedRefreshToken = current.refresh_token;
            }
            return null;
        }
    };

    const renew = (): Promise<User | null> => {
        if (!pendingRenew) {
            const locked: Promise<User | null> = navigator.locks
                .request('oidc-renew', renewLocked)
                //the lock types wrap the callback promise: unwrap it
                .then(user => user);
            pendingRenew = locked.finally(() => {
                pendingRenew = null;
            });
        }
        return pendingRenew;
    };

    // Current user: renewed in the background when close to expiry (the
    // current token is still used meanwhile), waited for only when expired.
    const getUser = async (): Promise<User | null> => {
        const user = await userManager.getUser();
        if (!user) {
            return null;
        }

        if ((user.expires_in ?? Infinity) > RENEW_MARGIN) {
            return user;
        }

        const renewable =
            !!user.refresh_token && user.refresh_token !== failedRefreshToken;

        if (!user.expired) {
            if (renewable) {
                renew().catch(() => {});
            }
            return user;
        }

        return renewable ? renew() : null;
    };

    //identity and permissions from the console login url: a failure ends the session
    const loadIdentity = async () => {
        try {
            await refreshUser(provider, loginUrl);
        } catch (e) {
            await clearSession();
            throw e;
        }
    };

    const provider: OidcAwareAuthProvider = {
        getLoginFlow: async () => {
            const metadata = await userManager.metadataService.getMetadata();
            const grants = metadata.grant_types_supported;
            const published: Record<LoginFlow, boolean> = {
                password: !!grants && grants.includes('password'),
                auth_code:
                    !!metadata.authorization_endpoint &&
                    (!grants || grants.includes('authorization_code')),
            };
            return LOGIN_FLOW_PRIORITY.find(flow => published[flow]) ?? null;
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
                    throw isCredentialsError(e)
                        ? new Error('ra.auth.sign_in_error')
                        : e;
                }
                await loadIdentity();
                return;
            }

            //authorization code flow: redirect, completed in handleCallback
            return userManager.signinRedirect();
        },
        handleCallback: async () => {
            const user = await userManager.signinRedirectCallback();
            await userManager.storeUser(user);
            await loadIdentity();
        },
        getAuthorization: async () => {
            const user = await getUser();
            if (!user) {
                //no usable token: a 401 makes react-admin log out
                await clearSession();
                throw new HttpError('ra.auth.auth_check_error', 401);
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
            //tokens are renewed ahead of expiry: a 401 means not authorized
            if (error.status === 401) {
                throw error;
            }
            if (error.status === 403) {
                throw {
                    logoutUser: false,
                    message: 'ra.notification.not_authorized',
                };
            }
        },
        logout: async () => {
            await clearSession();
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
