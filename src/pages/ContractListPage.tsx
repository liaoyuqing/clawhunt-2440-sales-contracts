import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Input, Table } from 'tdesign-react';
import type { PrimaryTableCol } from 'tdesign-react';
import { api } from '../api/client';
import type { ContractStatus, ContractSummary, Role } from '../api/types';
import { CONTRACT_STATUSES } from '../api/types';
import { FilterSelect } from '../components/FilterSelect';
import { StatusTag } from '../components/StatusTag';
import { formatDateTime, formatFen } from '../lib/format';
import { ROLE_LABEL, viewerForRole } from '../lib/roles';
import { STATUS_META } from '../lib/status';

interface ContractListPageProps {
  role: Role;
  onOpenContract: (id: string) => void;
}

const SEARCH_PLACEHOLDER = '搜索合同编号或企业名';

export function ContractListPage({ role, onOpenContract }: ContractListPageProps) {
  const viewer = useMemo(() => viewerForRole(role), [role]);
  const [status, setStatus] = useState<'' | ContractStatus>('');
  const [startMonth, setStartMonth] = useState('');
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<ContractSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [months, setMonths] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.listContracts(
        {
          status: status === '' ? undefined : status,
          startMonth: startMonth === '' ? undefined : startMonth,
          keyword: keyword.trim() === '' ? undefined : keyword.trim(),
        },
        viewer,
      );
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [keyword, startMonth, status, viewer]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let active = true;
    void api.listStartMonths(viewer).then((list) => {
      if (active) setMonths(list);
    });
    return () => {
      active = false;
    };
  }, [viewer]);

  const columns = useMemo(() => {
    const base: PrimaryTableCol<ContractSummary>[] = [
      {
        colKey: 'contractNo',
        title: '合同编号',
        width: 130,
        cell: ({ row }) => (
          <button
            type="button"
            className="link-button"
            onClick={() => onOpenContract(row.id)}
          >
            {row.contractNo}
          </button>
        ),
      },
      { colKey: 'companyName', title: '企业名', width: 195 },
      { colKey: 'unitName', title: '空间单元', width: 145 },
      {
        colKey: 'leasePeriod',
        title: '起止日期',
        width: 185,
        cell: ({ row }) => `${row.startDate} 至 ${row.endDate}`,
      },
      {
        colKey: 'firstYearAmountFen',
        title: '首年金额',
        width: 115,
        align: 'right',
        cell: ({ row }) => formatFen(row.firstYearAmountFen),
      },
      {
        colKey: 'totalAmountFen',
        title: '合同总额',
        width: 125,
        align: 'right',
        cell: ({ row }) => formatFen(row.totalAmountFen),
      },
      {
        colKey: 'status',
        title: '状态',
        width: 85,
        cell: ({ row }) => <StatusTag status={row.status} />,
      },
    ];

    if (role !== 'consultant') {
      base.push({ colKey: 'ownerName', title: '负责人', width: 80 });
    }

    base.push({
      colKey: 'signInitiatedAt',
      title: '发起签署时间',
      width: 150,
      cell: ({ row }) => (row.signInitiatedAt ? formatDateTime(row.signInitiatedAt) : '—'),
    });

    return base;
  }, [onOpenContract, role]);

  const statusOptions = [
    { label: '全部状态', value: '' },
    ...CONTRACT_STATUSES.map((item) => ({ label: STATUS_META[item].label, value: item })),
  ];

  const monthOptions = [
    { label: '全部月份', value: '' },
    ...months.map((month) => ({ label: month, value: month })),
  ];

  const roleHint =
    role === 'consultant'
      ? '顾问视角：仅显示本人线索下的合同（数据范围由后端过滤）'
      : `${ROLE_LABEL[role]}视角：显示全部线索下的合同`;

  return (
    <div className="list-page">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">招商合同</h1>
          <p className="page-header__desc">{roleHint}</p>
        </div>
        <span className="page-header__meta">金额单位：元</span>
      </header>

      <section className="filter-bar" aria-label="合同筛选">
        <FilterSelect
          id="filter-status"
          label="状态"
          value={status}
          options={statusOptions}
          onChange={(value) => setStatus(value as '' | ContractStatus)}
        />
        <FilterSelect
          id="filter-month"
          label="起租月份"
          value={startMonth}
          options={monthOptions}
          onChange={setStartMonth}
        />
        <div className="filter-field filter-field--grow">
          <label className="filter-field__label">关键词</label>
          <Input
            className="filter-input"
            value={keyword}
            placeholder={SEARCH_PLACEHOLDER}
            clearable
            onChange={(value) => setKeyword(String(value))}
          />
        </div>
        <Button
          theme="default"
          variant="outline"
          className="filter-reset"
          onClick={() => {
            setStatus('');
            setStartMonth('');
            setKeyword('');
          }}
        >
          重置
        </Button>
      </section>

      <section className="table-panel" aria-label="合同列表">
        <div className="table-panel__summary">
          <span>共 {total} 条</span>
          <span className="table-panel__scope">数据范围由后端过滤，前端不二次筛选</span>
        </div>
        <Table
          rowKey="id"
          data={items}
          columns={columns}
          loading={loading}
          hover
          empty="没有符合筛选条件的合同"
        />
        {error ? <p className="table-panel__error">{error}</p> : null}
      </section>
    </div>
  );
}