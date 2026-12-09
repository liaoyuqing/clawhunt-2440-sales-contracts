export function ManualReviewBanner() {
  return (
    <div
      className="manual-review-banner"
      role="alert"
      data-testid="manual-review-banner"
      style={{ backgroundColor: '#fef3f2', borderColor: '#f04438', color: '#8a1c17' }}
    >
      <span className="manual-review-banner__badge">需人工复核</span>
      <span className="manual-review-banner__text">
        该合同命中人工复核规则（报价版本调整且免租期超出标准），签署、撤销与作废需复核通过后执行。
      </span>
    </div>
  );
}
