import { mockApi } from './mock';
import type { ContractApi } from './contractApi';

/**
 * 对接点（唯一替换位置）：
 * 后端 /api/v1/sales/contracts 就绪后，用 HTTP 实现替换 mockApi，页面无需改动。
 * 契约见 src/api/contractApi.ts；mock 实现见 src/api/mock.ts。
 */
export const api: ContractApi = mockApi;
