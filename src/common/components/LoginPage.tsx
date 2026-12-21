// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { LoginForm as OidcLoginForm } from '@dslab/ra-auth-oidc';
import {
    Alert,
    Box,
    Button,
    CardContent,
    CircularProgress,
    Divider,
} from '@mui/material';
import { ReactNode, useEffect, useState } from 'react';
import { Login, LoginForm, useAuthProvider, useTranslate } from 'react-admin';
import { LoginFlows, OidcAwareAuthProvider } from '../provider/authProvider';

//providers without login flows: authorization code only
const DEFAULT_FLOWS: LoginFlows = { code: true, password: false };

type LoginState =
    | { status: 'loading' }
    | { status: 'ready'; flows: LoginFlows }
    | { status: 'error' };

/**
 * Login page driven by the flows published by the issuer: a login button for
 * the authorization code flow and/or a username/password form for the
 * password flow. A message is shown when the issuer can not be reached or
 * publishes no supported flow.
 */
export const LoginPage = () => {
    const authProvider = useAuthProvider() as
        | Partial<OidcAwareAuthProvider>
        | undefined;
    const translate = useTranslate();
    const [state, setState] = useState<LoginState>({ status: 'loading' });
    //incremented to fetch the flows again after an error
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        setState({ status: 'loading' });
        const resolve = authProvider?.getLoginFlows
            ? authProvider.getLoginFlows()
            : Promise.resolve(DEFAULT_FLOWS);

        resolve
            .then(flows => {
                if (active) {
                    setState({ status: 'ready', flows });
                }
            })
            .catch(() => {
                //metadata not available (issuer unreachable or invalid)
                if (active) {
                    setState({ status: 'error' });
                }
            });

        return () => {
            active = false;
        };
    }, [authProvider, attempt]);

    const message = (key: string, action?: ReactNode) => (
        <CardContent>
            <Alert severity="warning" action={action}>
                {translate(key)}
            </Alert>
        </CardContent>
    );

    const content = () => {
        if (state.status === 'loading') {
            return (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                    <CircularProgress size={24} />
                </Box>
            );
        }

        if (state.status === 'error') {
            return message(
                'messages.login.unreachable',
                <Button
                    color="inherit"
                    size="small"
                    onClick={() => setAttempt(a => a + 1)}
                >
                    {translate('messages.login.retry')}
                </Button>
            );
        }

        const { code, password } = state.flows;
        if (!code && !password) {
            return message('messages.login.no_methods');
        }

        return (
            <>
                {code && <OidcLoginForm />}
                {code && password && <Divider />}
                {password && <LoginForm />}
            </>
        );
    };

    return (
        <Login sx={{ backgroundColor: '#00023b', backgroundImage: 'none' }}>
            {content()}
        </Login>
    );
};
