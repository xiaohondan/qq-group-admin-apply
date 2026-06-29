import rules from './rules.json';

export interface ApplicationData {
  qq: string;
  reason: string;
  source: string;
  agreement: boolean;
}

export function validateApplication(data: ApplicationData) {
  const errors: string[] = [];
  const qq = data.qq.trim();

  if (!new RegExp(rules.qq.pattern).test(qq)) {
    errors.push('QQ 号必须是数字');
  }
  if (qq.length < rules.qq.minLength || qq.length > rules.qq.maxLength) {
    errors.push(
      `QQ 号长度应在 ${rules.qq.minLength}-${rules.qq.maxLength} 位之间`
    );
  }

  const reason = data.reason.trim();
  if (!reason) {
    errors.push('请填写申请理由');
  }
  if (reason.length > rules.reason.maxLength) {
    errors.push(`申请理由不能超过 ${rules.reason.maxLength} 个字符`);
  }

  const source = data.source.trim();
  if (source.length < rules.source.minLength) {
    errors.push('请填写入群来源');
  }
  if (source.length > rules.source.maxLength) {
    errors.push('入群来源过长');
  }

  if (!data.agreement) {
    errors.push('请先阅读并同意群规');
  }

  return { ok: errors.length === 0, errors };
}

export function containsBannedKeyword(text: string) {
  const lower = text.toLowerCase();
  return rules.bannedKeywords.filter((k) => lower.includes(k.toLowerCase()));
}
