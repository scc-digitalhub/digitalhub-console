// SPDX-FileCopyrightText: © 2025 DSLab - Fondazione Bruno Kessler
//
// SPDX-License-Identifier: Apache-2.0

import { StompSubscription } from '@stomp/stompjs';
import { ReactElement, useEffect, useRef } from 'react';
import {
    RaRecord,
    ShowBase,
    ShowControllerProps,
    useResourceContext,
} from 'react-admin';
import { useQueryClient } from '@tanstack/react-query';
import { useRootSelector } from '@dslab/ra-root-selector';
import { useStompClientContext, useStompConnection } from '../StompContext';
import { useParams } from 'react-router-dom';

export const ShowBaseLive = <RecordType extends RaRecord = any>({
    children,
    ...props
}: { children: ReactElement } & ShowControllerProps<RecordType>) => {
    const { id: propsId } = props;
    const resource = useResourceContext(props);
    const { root } = useRootSelector();
    const queryClient = useQueryClient();
    const client = useStompClientContext();
    const connection = useStompConnection();
    const subscription = useRef<StompSubscription | null>(null);
    const { id: routeId } = useParams<'id'>();
    const id =
        propsId != null
            ? propsId
            : routeId
            ? decodeURIComponent(routeId)
            : undefined;

    useEffect(() => {
        //notifications are per project: Core authorizes each project's channel
        const topic = `/notifications/${root}/${resource}/${id}`;
        if (
            client &&
            connection > 0 &&
            client.connected &&
            queryClient &&
            root &&
            resource &&
            id
        ) {
            console.log('subscribing to', topic);
            const callback = message => {
                const notification = JSON.parse(message.body);
                const record = notification.record;
                const state = record?.status?.state;
                // Ignore deletion states — the resource no longer exists.
                if (state === 'DELETING' || state === 'DELETED') return;

                const queryKey = [resource, 'getOne', { id: String(id) }];
                // useGetOne stores the raw record directly (queryFn unwraps { data }).
                const existing = queryClient.getQueryData<RaRecord>(queryKey);
                if (record?.id && existing) {
                    // update only status in place, this is for live updates
                    queryClient.setQueryData(queryKey, {
                        ...existing,
                        status: record.status,
                    });
                } else {
                    queryClient.invalidateQueries({ queryKey });
                }
            };
            subscription.current = client.subscribe(topic, callback);
        }

        return () => {
            if (subscription.current !== null) {
                //a closed connection already dropped its subscriptions
                if (client?.connected) {
                    console.log('unsubscribing from', topic);
                    subscription.current.unsubscribe();
                }
                subscription.current = null;
            }
        };
    }, [client, connection, id, queryClient, resource, root]);

    return <ShowBase<RecordType> {...props}>{children}</ShowBase>;
};
