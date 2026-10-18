// Server-only credential issuance helper. Never import this module into admin/public code.
// The caller stores token directly in its secret manager and sends only secretHash to
// cms_register_automation_credential. This module has no logging or network side effects.
export async function createAutomationCredentialMaterial(cryptoProvider=globalThis.crypto) {
  const id=cryptoProvider.randomUUID();
  const bytes=cryptoProvider.getRandomValues(new Uint8Array(32));
  const hex=value=>Array.from(value,byte=>byte.toString(16).padStart(2,'0')).join('');
  const token=`vba_dev_${id}.${hex(bytes)}`;
  const digest=await cryptoProvider.subtle.digest('SHA-256',new TextEncoder().encode(token));
  return {id,token,secretHash:hex(new Uint8Array(digest))};
}
