import type { CaptureKind } from './chemist-capture';

/** Photo-storage consent is not permission to send images to Google. */
export function canStartCloudReading(input: {
  kind: CaptureKind; consent: boolean; saving: boolean; reading: boolean;
  recorded: boolean; step: string; photoCount: number;
}): boolean {
  return input.kind !== 'sale' && input.consent && !input.saving && !input.reading &&
    !input.recorded && input.step === 'details' && input.photoCount > 0;
}

/** External Supabase connections may supply only the public Vite config names. */
export function resolveReaderAuthConfig(runtime: { url?: string | undefined; key?: string | undefined }, publicConfig: { url?: string | undefined; key?: string | undefined }) {
  return { url: runtime.url || publicConfig.url, key: runtime.key || publicConfig.key };
}