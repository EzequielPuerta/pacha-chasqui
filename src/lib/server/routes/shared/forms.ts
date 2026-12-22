/** Reading what a form posted. */
export const text = (data: FormData, key: string) => String(data.get(key) ?? '').trim();
