import type { ContractDetail } from '../../api/types';
import { formatDate, formatDateTime, formatFen, PAYMENT_CYCLE_LABEL } from '../../lib/format';

interface InfoField {
  label: string;
  value: string;
  money?: boolean;
}

export function BasicInfoCard({ contract }: { contract: ContractDetail }) {
  const fields: InfoField[] = [
    { label: '企业名称', value: contract.companyName },
    { label: '签署人', value: `${contract.signerName}（${contract.signerTitle}）` },
    { label: '空间单元', value: contract.unitName },
    { label: '工位数', value: `${contract.seatCount} 个` },
    { label: '租期', value: `${contract.startDate} 至 ${contract.endDate}` },
    { label: '付款周期', value: PAYMENT_CYCLE_LABEL[contract.paymentCycle] },
    { label: '免租天数', value: `${contract.rentFreeDays} 天` },
    { label: '成交月租', value: formatFen(contract.monthlyRentFen), money: true },
    { label: '合同总额', value: formatFen(contract.totalAmountFen), money: true },
    { label: '首年金额', value: formatFen(contract.firstYearAmountFen), money: true },
    { label: '押金', value: formatFen(contract.depositFen), money: true },
  ];

  return (
    <section className="panel info-panel" data-testid="basic-info" aria-label="合同基本信息">
      <header className="panel__header">
        <h2 className="panel__title">基本信息</h2>
        <span className="panel__hint">全部字段只读，金额以「分」存储，展示时转千分位</span>
      </header>
      <dl className="info-grid">
        {fields.map((field) => (
          <div className="info-item" key={field.label}>
            <dt className="info-item__label">{field.label}</dt>
            <dd className={field.money ? 'info-item__value info-item__value--money' : 'info-item__value'}>
              {field.money ? `¥ ${field.value}` : field.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="quote-source" data-testid="quote-source">
        金额来自报价 {contract.quoteNo} 第 {contract.quoteVersion} 版（审批通过于{' '}
        {formatDateTime(contract.attachments[2]?.updatedAt ?? contract.startDate)}）
      </p>
      <p className="info-footnote">租期自 {formatDate(contract.startDate)} 起，含免租期 {contract.rentFreeDays} 天。</p>
    </section>
  );
}
