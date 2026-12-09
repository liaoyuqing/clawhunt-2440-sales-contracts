import { useEffect, useState } from 'react';
import { Button, Dialog, Textarea } from 'tdesign-react';

interface ReasonDialogProps {
  visible: boolean;
  title: string;
  fieldLabel: string;
  placeholder: string;
  confirmText: string;
  secondConfirmText?: string;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}

export function ReasonDialog({
  visible,
  title,
  fieldLabel,
  placeholder,
  confirmText,
  secondConfirmText,
  onCancel,
  onSubmit,
}: ReasonDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    if (visible) {
      setReason('');
      setError('');
      setStep(1);
    }
  }, [visible]);

  const requiresSecondStep = Boolean(secondConfirmText);

  function handleNext() {
    if (!reason.trim()) {
      setError(`请填写${fieldLabel}`);
      return;
    }
    setError('');
    if (requiresSecondStep) {
      setStep(2);
      return;
    }
    onSubmit(reason.trim());
  }

  return (
    <Dialog
      visible={visible}
      header={title}
      width={560}
      destroyOnClose
      onClose={onCancel}
      footer={
        <div className="dialog-footer">
          <Button theme="default" variant="outline" onClick={onCancel}>
            取消
          </Button>
          {step === 1 ? (
            <Button theme={requiresSecondStep ? 'primary' : 'danger'} onClick={handleNext}>
              {requiresSecondStep ? '下一步' : confirmText}
            </Button>
          ) : (
            <>
              <Button theme="default" variant="outline" onClick={() => setStep(1)}>
                返回修改
              </Button>
              <Button theme="danger" onClick={() => onSubmit(reason.trim())}>
                {confirmText}
              </Button>
            </>
          )}
        </div>
      }
    >
      {step === 1 ? (
        <div className="reason-form">
          <label className="reason-form__label" htmlFor="reason-input">
            {fieldLabel}（必填）
          </label>
          <Textarea
            id="reason-input"
            value={reason}
            placeholder={placeholder}
            maxlength={200}
            autosize={{ minRows: 3, maxRows: 5 }}
            onChange={(value) => {
              setReason(String(value));
              if (error) setError('');
            }}
          />
          <div className="reason-form__meta">
            <span className="reason-form__error" role="alert">
              {error}
            </span>
            <span className="reason-form__count">{reason.length}/200</span>
          </div>
        </div>
      ) : (
        <div className="confirm-step">
          <p className="confirm-step__title">再次确认</p>
          <p className="confirm-step__text">{secondConfirmText}</p>
          <p className="confirm-step__reason">原因：{reason}</p>
        </div>
      )}
    </Dialog>
  );
}
