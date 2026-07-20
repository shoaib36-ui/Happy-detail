import type { QueryKey, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import type { BacktestInput, BacktestResult, HealthStatus, HistoryEntry, HistoryInput, PatternStat, PredictionInput, PredictionResult, Stats, SuccessResponse } from './api.schemas';
import { customFetch } from '../custom-fetch';
import type { ErrorType, BodyType } from '../custom-fetch';
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
export declare const getHealthCheckUrl: () => string;
/**
 * @summary Health check
 */
export declare const healthCheck: (options?: RequestInit) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: QueryKey;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
/**
 * @summary Health check
 */
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetPredictionUrl: () => string;
/**
 * @summary Get next prediction based on history
 */
export declare const getPrediction: (predictionInput: PredictionInput, options?: RequestInit) => Promise<PredictionResult>;
export declare const getGetPredictionMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof getPrediction>>, TError, {
        data: BodyType<PredictionInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof getPrediction>>, TError, {
    data: BodyType<PredictionInput>;
}, TContext>;
export type GetPredictionMutationResult = NonNullable<Awaited<ReturnType<typeof getPrediction>>>;
export type GetPredictionMutationBody = BodyType<PredictionInput>;
export type GetPredictionMutationError = ErrorType<unknown>;
/**
* @summary Get next prediction based on history
*/
export declare const useGetPrediction: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof getPrediction>>, TError, {
        data: BodyType<PredictionInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof getPrediction>>, TError, {
    data: BodyType<PredictionInput>;
}, TContext>;
export declare const getGetHistoryUrl: () => string;
/**
 * @summary Get full game history
 */
export declare const getHistory: (options?: RequestInit) => Promise<HistoryEntry[]>;
export declare const getGetHistoryQueryKey: () => readonly ["/api/history"];
export declare const getGetHistoryQueryOptions: <TData = Awaited<ReturnType<typeof getHistory>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getHistory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getHistory>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetHistoryQueryResult = NonNullable<Awaited<ReturnType<typeof getHistory>>>;
export type GetHistoryQueryError = ErrorType<unknown>;
/**
 * @summary Get full game history
 */
export declare function useGetHistory<TData = Awaited<ReturnType<typeof getHistory>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getHistory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getAddHistoryUrl: () => string;
/**
 * @summary Add a result to history
 */
export declare const addHistory: (historyInput: HistoryInput, options?: RequestInit) => Promise<HistoryEntry>;
export declare const getAddHistoryMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof addHistory>>, TError, {
        data: BodyType<HistoryInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof addHistory>>, TError, {
    data: BodyType<HistoryInput>;
}, TContext>;
export type AddHistoryMutationResult = NonNullable<Awaited<ReturnType<typeof addHistory>>>;
export type AddHistoryMutationBody = BodyType<HistoryInput>;
export type AddHistoryMutationError = ErrorType<unknown>;
/**
* @summary Add a result to history
*/
export declare const useAddHistory: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof addHistory>>, TError, {
        data: BodyType<HistoryInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof addHistory>>, TError, {
    data: BodyType<HistoryInput>;
}, TContext>;
export declare const getClearHistoryUrl: () => string;
/**
 * @summary Clear all history
 */
export declare const clearHistory: (options?: RequestInit) => Promise<SuccessResponse>;
export declare const getClearHistoryMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof clearHistory>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof clearHistory>>, TError, void, TContext>;
export type ClearHistoryMutationResult = NonNullable<Awaited<ReturnType<typeof clearHistory>>>;
export type ClearHistoryMutationError = ErrorType<unknown>;
/**
* @summary Clear all history
*/
export declare const useClearHistory: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof clearHistory>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof clearHistory>>, TError, void, TContext>;
export declare const getGetPatternsUrl: () => string;
/**
 * @summary Get all tracked patterns with their success rates
 */
export declare const getPatterns: (options?: RequestInit) => Promise<PatternStat[]>;
export declare const getGetPatternsQueryKey: () => readonly ["/api/patterns"];
export declare const getGetPatternsQueryOptions: <TData = Awaited<ReturnType<typeof getPatterns>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getPatterns>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getPatterns>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetPatternsQueryResult = NonNullable<Awaited<ReturnType<typeof getPatterns>>>;
export type GetPatternsQueryError = ErrorType<unknown>;
/**
 * @summary Get all tracked patterns with their success rates
 */
export declare function useGetPatterns<TData = Awaited<ReturnType<typeof getPatterns>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getPatterns>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetStatsUrl: () => string;
/**
 * @summary Get overall prediction accuracy stats
 */
export declare const getStats: (options?: RequestInit) => Promise<Stats>;
export declare const getGetStatsQueryKey: () => readonly ["/api/stats"];
export declare const getGetStatsQueryOptions: <TData = Awaited<ReturnType<typeof getStats>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getStats>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetStatsQueryResult = NonNullable<Awaited<ReturnType<typeof getStats>>>;
export type GetStatsQueryError = ErrorType<unknown>;
/**
 * @summary Get overall prediction accuracy stats
 */
export declare function useGetStats<TData = Awaited<ReturnType<typeof getStats>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getRunBacktestUrl: () => string;
/**
 * @summary Run backtest on provided history sequence
 */
export declare const runBacktest: (backtestInput: BacktestInput, options?: RequestInit) => Promise<BacktestResult>;
export declare const getRunBacktestMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof runBacktest>>, TError, {
        data: BodyType<BacktestInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof runBacktest>>, TError, {
    data: BodyType<BacktestInput>;
}, TContext>;
export type RunBacktestMutationResult = NonNullable<Awaited<ReturnType<typeof runBacktest>>>;
export type RunBacktestMutationBody = BodyType<BacktestInput>;
export type RunBacktestMutationError = ErrorType<unknown>;
/**
* @summary Run backtest on provided history sequence
*/
export declare const useRunBacktest: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof runBacktest>>, TError, {
        data: BodyType<BacktestInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof runBacktest>>, TError, {
    data: BodyType<BacktestInput>;
}, TContext>;
export {};
//# sourceMappingURL=api.d.ts.map