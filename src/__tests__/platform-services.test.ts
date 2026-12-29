import { Linking, Platform, Share } from 'react-native';

describe('platform services', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.resetModules();
  });

  it('openUrl hands the URL to Linking, ignoring the web options', async () => {
    const { openUrl } = require('../lib/platform-services');
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    await openUrl('https://example.com', { download: true });
    expect(open).toHaveBeenCalledWith('https://example.com');
  });

  it('shareContent opens the share sheet and rejects when dismissed', async () => {
    const { shareContent, canShare } = require('../lib/platform-services');
    expect(Platform.OS).toBe('ios');
    expect(canShare()).toBe(true);
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValueOnce({ action: Share.sharedAction })
      .mockResolvedValueOnce({ action: Share.dismissedAction });
    await shareContent({ message: 'Get it: https://x', url: 'https://x' });
    expect(share).toHaveBeenCalledWith({
      message: 'Get it: https://x',
      url: 'https://x',
    });
    await expect(shareContent({ message: 'm' })).rejects.toThrow(/dismissed/);
  });

  it('copyText uses the optional clipboard module when installed', async () => {
    const setString = jest.fn();
    jest.doMock(
      '@react-native-clipboard/clipboard',
      () => ({ __esModule: true, default: { setString } }),
      { virtual: true }
    );
    const { copyText, canCopyText } = require('../lib/platform-services');
    expect(canCopyText()).toBe(true);
    await copyText('hello');
    expect(setString).toHaveBeenCalledWith('hello');
  });

  it('copyText rejects without the clipboard module', async () => {
    jest.doMock(
      '@react-native-clipboard/clipboard',
      () => {
        throw new Error('Cannot find module');
      },
      { virtual: true }
    );
    const { copyText, canCopyText } = require('../lib/platform-services');
    expect(canCopyText()).toBe(false);
    await expect(copyText('x')).rejects.toThrow(/not installed/);
  });
});
