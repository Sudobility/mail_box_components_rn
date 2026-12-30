import { Platform, Share } from 'react-native';
import {
  acceptsFile,
  bytesToUri,
  canPickFile,
  canSaveFile,
  pickFile,
  saveFile,
  setFileServices,
  type PickedFile,
} from '../lib/file-services';
import { encodeBase64 } from '../lib/file-services.shared';

const originalOS = Platform.OS;
const setOS = (os: string) => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
};

afterEach(() => {
  setFileServices({ saveFile: undefined, pickFile: undefined });
  setOS(originalOS);
  jest.restoreAllMocks();
});

const bytes = (text: string) =>
  new Uint8Array(Array.from(text, c => c.charCodeAt(0)));

describe('saveFile without a registered implementation', () => {
  it('shares text through the share sheet', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction });
    expect(canSaveFile()).toBe(false);
    expect(canSaveFile('binary')).toBe(false);
    expect(canSaveFile('text')).toBe(true);
    await saveFile({ name: 'notes.txt', mime: 'text/plain', data: 'hello' });
    expect(share).toHaveBeenCalledWith({
      message: 'hello',
      title: 'notes.txt',
    });
  });

  it('rejects when the share sheet is dismissed', async () => {
    jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.dismissedAction });
    await expect(
      saveFile({ name: 'a.txt', mime: 'text/plain', data: 'x' })
    ).rejects.toThrow(/dismissed/);
  });

  it('rejects binary data with an Error naming the seam', async () => {
    const share = jest.spyOn(Share, 'share');
    await expect(
      saveFile({ name: 'a.bin', mime: 'application/pdf', data: bytes('ab') })
    ).rejects.toThrow(/setFileServices\(\{ saveFile \}\)/);
    expect(share).not.toHaveBeenCalled();
  });

  it('rejects text where there is no share sheet', async () => {
    setOS('macos');
    const share = jest.spyOn(Share, 'share');
    expect(canSaveFile('text')).toBe(false);
    await expect(
      saveFile({ name: 'a.txt', mime: 'text/plain', data: 'x' })
    ).rejects.toThrow(/no share sheet on macos/);
    expect(share).not.toHaveBeenCalled();
  });
});

describe('pickFile without a registered implementation', () => {
  it('resolves [] and says it cannot', async () => {
    expect(canPickFile()).toBe(false);
    expect(await pickFile({ accept: '.pdf', multiple: true })).toEqual([]);
    expect(await pickFile()).toEqual([]);
  });
});

describe('setFileServices', () => {
  it('routes saveFile and pickFile to the app', async () => {
    const picked: PickedFile[] = [
      {
        name: 'a.txt',
        mime: 'text/plain',
        size: 2,
        uri: 'file:///a.txt',
        bytes: async () => bytes('hi'),
        text: async () => 'hi',
      },
    ];
    const save = jest.fn().mockResolvedValue(undefined);
    const pick = jest.fn().mockResolvedValue(picked);
    const share = jest.spyOn(Share, 'share');
    setFileServices({ saveFile: save });
    setFileServices({ pickFile: pick });
    expect(canSaveFile()).toBe(true);
    expect(canPickFile()).toBe(true);

    const options = {
      name: 'a.bin',
      mime: 'application/pdf',
      data: bytes('a'),
    };
    await saveFile(options);
    expect(save).toHaveBeenCalledWith(options);
    expect(share).not.toHaveBeenCalled();
    expect(await pickFile({ accept: '.txt' })).toBe(picked);
    expect(pick).toHaveBeenCalledWith({ accept: '.txt' });

    setFileServices({ saveFile: undefined });
    expect(canSaveFile()).toBe(false);
    expect(canPickFile()).toBe(true);
  });
});

describe('bytesToUri', () => {
  it('gives a base64 data URI with nothing to release', () => {
    const made = bytesToUri(bytes('foobar'), 'image/png');
    expect(made.uri).toBe('data:image/png;base64,Zm9vYmFy');
    expect(() => made.release()).not.toThrow();
  });
});

describe('encodeBase64', () => {
  it('encodes every padding case', () => {
    expect(encodeBase64(new Uint8Array())).toBe('');
    expect(encodeBase64(bytes('f'))).toBe('Zg==');
    expect(encodeBase64(bytes('fo'))).toBe('Zm8=');
    expect(encodeBase64(bytes('foo'))).toBe('Zm9v');
    expect(encodeBase64(new Uint8Array([0, 255, 254, 253]))).toBe('AP/+/Q==');
  });

  it('agrees with Buffer on every byte value', () => {
    const all = new Uint8Array(Array.from({ length: 256 }, (_, i) => i));
    expect(encodeBase64(all)).toBe(Buffer.from(all).toString('base64'));
  });
});

describe('acceptsFile', () => {
  it('matches extensions, MIME types and wildcards', () => {
    const pdf = { name: 'Report.PDF', mime: 'application/pdf' };
    expect(acceptsFile(undefined, pdf)).toBe(true);
    expect(acceptsFile('.pdf', pdf)).toBe(true);
    expect(acceptsFile('image/*, .txt', pdf)).toBe(false);
    expect(acceptsFile('application/*', pdf)).toBe(true);
  });
});
