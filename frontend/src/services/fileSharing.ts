import type { DocumentPickerAsset } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export async function shareOrDownloadFile(params: {
  filename: string;
  content: string | Uint8Array;
  mimeType: string;
  uti?: string;
  previewOnMobile?: boolean;
}): Promise<string> {
  const { filename, content, mimeType, uti, previewOnMobile = false } = params;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const blobPart =
      typeof content === 'string' ? content : new Uint8Array(content);
    const blob = new Blob([blobPart], { type: mimeType });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => {
      window.URL.revokeObjectURL(blobUrl);
    }, 1000);
    return filename;
  }

  const targetFile = new File(Paths.document, filename);
  targetFile.create({ intermediates: true, overwrite: true });
  await targetFile.write(
    typeof content === 'string' ? content : new Uint8Array(content)
  );

  if (previewOnMobile) {
    try {
      if (await targetFile.canPreview({ mimeType })) {
        await targetFile.preview({ mimeType, title: filename });
        return targetFile.uri;
      }
    } catch {
      // Fallback to share sheet if no viewer is registered
    }
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(targetFile.uri, {
      mimeType,
      UTI: uti,
      dialogTitle: filename,
    });
  }

  return targetFile.uri;
}

export async function readPickedAssetText(
  asset: DocumentPickerAsset
): Promise<string> {
  if (Platform.OS === 'web') {
    if (asset.file) {
      return asset.file.text();
    }
    if (asset.base64) {
      return decodeBase64Utf8(asset.base64);
    }
    const res = await fetch(asset.uri);
    return res.text();
  }

  try {
    const file = new File(asset.uri);
    return await file.text();
  } catch (err) {
    if (asset.base64) {
      return decodeBase64Utf8(asset.base64);
    }
    const res = await fetch(asset.uri);
    if (!res.ok) {
      throw err;
    }
    return res.text();
  }
}

export async function readPickedAssetBytes(
  asset: DocumentPickerAsset
): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    if (asset.file) {
      const buf = await asset.file.arrayBuffer();
      return new Uint8Array(buf);
    }
    if (asset.base64) {
      return decodeBase64Bytes(asset.base64);
    }
    const res = await fetch(asset.uri);
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  }

  try {
    const file = new File(asset.uri);
    return await file.bytes();
  } catch (err) {
    if (asset.base64) {
      return decodeBase64Bytes(asset.base64);
    }
    const res = await fetch(asset.uri);
    if (!res.ok) {
      throw err;
    }
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  }
}

export async function readBillAttachmentBytes(
  billUri: string
): Promise<Uint8Array | null> {
  const uri = (billUri ?? '').trim();
  if (!uri) return null;

  try {
    if (uri.startsWith('data:')) {
      return decodeBase64Bytes(uri);
    }
    if (Platform.OS === 'web') {
      const res = await fetch(uri);
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      return new Uint8Array(buf);
    }
    const file = new File(uri);
    return await file.bytes();
  } catch {
    return null;
  }
}

export async function restoreBillAttachmentFile(params: {
  bytes: Uint8Array;
  name: string;
  mimeType?: string;
}): Promise<string> {
  const { bytes, name, mimeType } = params;
  const safeName = (name || `bill-${Date.now()}`).replace(
    /[^a-zA-Z0-9._-]/g,
    '_'
  );
  const safeMime = mimeType || 'application/octet-stream';

  if (Platform.OS === 'web') {
    const b64 = encodeBytesBase64(bytes);
    return `data:${safeMime};base64,${b64}`;
  }

  const storedName = `${Date.now()}-${safeName}`;
  const targetFile = new File(Paths.document, 'site-bills', storedName);
  targetFile.create({ intermediates: true, overwrite: true });
  await targetFile.write(new Uint8Array(bytes));
  return targetFile.uri;
}

function encodeBytesBase64(bytes: Uint8Array): string {
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function saveBillAttachment(
  asset: DocumentPickerAsset
): Promise<{ billUri: string; billName: string; billMime: string }> {
  const safeName = (asset.name || `bill-${Date.now()}`).replace(
    /[^a-zA-Z0-9._-]/g,
    '_'
  );
  const billMime = asset.mimeType || 'application/octet-stream';

  if (Platform.OS === 'web') {
    return {
      billUri: asset.uri,
      billName: asset.name || safeName,
      billMime,
    };
  }

  const bytes = await readPickedAssetBytes(asset);
  const storedName = `${Date.now()}-${safeName}`;
  const targetFile = new File(Paths.document, 'site-bills', storedName);
  targetFile.create({ intermediates: true, overwrite: true });
  await targetFile.write(bytes);

  return {
    billUri: targetFile.uri,
    billName: asset.name || safeName,
    billMime,
  };
}

export async function openOrShareAttachment(params: {
  uri: string;
  name: string;
  mimeType?: string;
}): Promise<void> {
  const { uri, name, mimeType } = params;
  if (!uri) return;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(uri, '_blank', 'noopener,noreferrer');
    return;
  }

  const file = new File(uri);
  try {
    if (await file.canPreview({ mimeType })) {
      await file.preview({ mimeType, title: name || 'Bill Attachment' });
      return;
    }
  } catch {
    // Fallback to share sheet if direct preview fails
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType,
      dialogTitle: name || 'Bill Attachment',
    });
  }
}

function decodeBase64Bytes(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64Utf8(base64: string): string {
  const bytes = decodeBase64Bytes(base64);
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8').decode(bytes);
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}
