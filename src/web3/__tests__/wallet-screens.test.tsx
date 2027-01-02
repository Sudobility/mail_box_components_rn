/**
 * The wallet screens the web package also has (`@sudobility/components/web3`),
 * with the web's props: what `@sudobility/ui/components/web3` hands to shared
 * code on React Native.
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { Image as NativeImage, Text, View } from 'react-native';
import { AuthStatus, ChainType } from '@sudobility/types';
import {
  WalletConnectScreen,
  WalletDropdownMenu,
  WalletIcon,
  WalletVerifyScreen,
  detectWalletEnvironment,
  setWalletEnvironmentDetector,
  type WalletOption,
} from '../index';

/*
  `jest.mocks.cjs` replaces the kit's root (`../index` from a domain folder)
  with a small stand-in, because the whole kit cannot load under jest (its
  gesture-handler import). These screens are drawn with the kit's own
  pieces, so the root is rebuilt here from the real modules they use.
*/
jest.mock('../../index', () => ({
  ...jest.requireActual('../../lib/utils'),
  ...jest.requireActual('../../lib/a11y'),
  ...jest.requireActual('../../lib/web-events'),
  ...jest.requireActual('../../ui/Dropdown'),
  ...jest.requireActual('../../ui/Avatar'),
  ...jest.requireActual('../../ui/Badge'),
  ...jest.requireActual('../../ui/ChainBadge'),
}));

const connectLabels = {
  ethereum: 'Ethereum',
  solana: 'Solana',
  available: 'Available',
  notAvailable: 'Not Available',
  noWalletText: 'No wallet?',
  installMetaMask: 'Install MetaMask',
  installPhantom: 'Install Phantom',
  extensionsNotSupported: 'No extensions here',
  useChromeForSolana: 'Use a desktop browser',
};
const verifyLabels = {
  pageTitle: 'Verify',
  pageDescription: 'Sign to verify',
  connectedWalletLabel: 'Connected Wallet',
  ethereumChainLabel: 'Ethereum',
  solanaChainLabel: 'Solana',
  signInEthereumTitle: 'Sign with Ethereum',
  signInEthereumDescription: 'Proves the wallet is yours',
  signInSolanaTitle: 'Sign with Solana',
  signInSolanaDescription: 'Proves the Solana wallet is yours',
  signMessageButton: 'Sign Message',
  signingButton: 'Signing...',
  useDifferentWallet: 'Use a different wallet',
};
const option = (
  name: string,
  onClick: () => void = jest.fn(),
  more: Partial<WalletOption> = {}
): WalletOption => ({
  id: name,
  name,
  available: true,
  chainType: 'evm',
  onClick,
  ...more,
});
const PNG = 'data:image/png;base64,AAAA';

describe('detectWalletEnvironment', () => {
  afterEach(() => setWalletEnvironmentDetector(null));

  it('finds no extensions and no browser wallet on a device', () => {
    expect(detectWalletEnvironment()).toEqual({
      supportsExtensions: false,
      hasBuiltInWallet: false,
    });
  });

  it('asks the detector the app registered, until it is cleared', () => {
    setWalletEnvironmentDetector(() => ({
      supportsExtensions: true,
      hasBuiltInWallet: true,
    }));
    expect(detectWalletEnvironment()).toEqual({
      supportsExtensions: true,
      hasBuiltInWallet: true,
    });
    setWalletEnvironmentDetector(null);
    expect(detectWalletEnvironment().supportsExtensions).toBe(false);
  });
});

describe('WalletIcon', () => {
  it('draws a glyph for the wallet named, announced as on web', () => {
    render(<WalletIcon wallet='MetaMask' />);
    expect(screen.getByLabelText('MetaMask wallet')).toBeTruthy();
    expect(screen.getByText('🦊')).toBeTruthy();
  });

  it('draws the connector icon when it is a raster image', () => {
    render(<WalletIcon wallet='MetaMask' connector={{ icon: PNG }} />);
    expect(screen.queryByText('🦊')).toBeNull();
    expect(screen.UNSAFE_getByType(NativeImage).props.source.uri).toBe(PNG);
  });

  it('keeps the glyph for an SVG icon, which the image view cannot draw', () => {
    render(
      <WalletIcon
        wallet='WalletConnect'
        connector={{ icon: 'data:image/svg+xml;base64,AAAA' }}
      />
    );
    expect(screen.getByText('🔗')).toBeTruthy();
  });

  it('falls back to the glyph when the image fails to load', () => {
    render(<WalletIcon wallet='MetaMask' connector={{ icon: PNG }} />);
    fireEvent(screen.UNSAFE_getByType(NativeImage), 'error');
    expect(screen.getByText('🦊')).toBeTruthy();
  });

  it('still takes a provider, and a label', () => {
    render(<WalletIcon wallet='My wallet' provider='phantom' showLabel />);
    expect(screen.getByText('👻')).toBeTruthy();
    expect(screen.getByText('Phantom')).toBeTruthy();
  });
});

describe('WalletConnectScreen', () => {
  it('lists the wallets of the active tab and connects the one pressed', () => {
    const onClick = jest.fn();
    const onTabChange = jest.fn();
    render(
      <WalletConnectScreen
        evmWallets={[option('MetaMask', onClick), option('WalletConnect')]}
        solanaWallets={[option('Phantom', jest.fn(), { chainType: 'solana' })]}
        activeTab='ethereum'
        onTabChange={onTabChange}
        labels={connectLabels}
      />
    );
    fireEvent.press(
      screen.getByLabelText('Connect MetaMask wallet for Ethereum network')
    );
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Phantom')).toBeNull();
    expect(screen.getByRole('link')).toHaveTextContent('Install MetaMask');
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0].props.accessibilityState.selected).toBe(true);
    fireEvent.press(tabs[1]);
    expect(onTabChange).toHaveBeenCalledWith('solana');
  });

  it('disables every wallet while one is connecting', () => {
    const onClick = jest.fn();
    render(
      <WalletConnectScreen
        evmWallets={[option('MetaMask'), option('WalletConnect', onClick)]}
        solanaWallets={[]}
        activeTab='ethereum'
        onTabChange={() => {}}
        connectingWallet='MetaMask'
        labels={connectLabels}
      />
    );
    const other = screen.getByLabelText(
      'Connect WalletConnect wallet for Ethereum network'
    );
    expect(other.props.accessibilityState.disabled).toBe(true);
    fireEvent.press(other);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows the error as an alert and, without extensions, the Solana notice', () => {
    render(
      <WalletConnectScreen
        evmWallets={[]}
        solanaWallets={[option('Phantom', jest.fn(), { chainType: 'solana' })]}
        activeTab='solana'
        onTabChange={() => {}}
        error='It failed'
        browserSupportsExtensions={false}
        labels={connectLabels}
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('It failed');
    expect(screen.getByText('No extensions here')).toBeTruthy();
    expect(screen.getByText('Use a desktop browser')).toBeTruthy();
    expect(screen.queryByText('Phantom')).toBeNull();
  });

  it('shows only the progress while auto-connecting', () => {
    render(
      <WalletConnectScreen
        evmWallets={[option('MetaMask')]}
        solanaWallets={[]}
        activeTab='ethereum'
        onTabChange={() => {}}
        isAutoConnecting
        labels={{ ...connectLabels, autoConnectTitle: 'Connecting' }}
      />
    );
    expect(screen.getByText('Connecting')).toBeTruthy();
    expect(screen.queryByText('MetaMask')).toBeNull();
    expect(screen.queryByText('⏳')).toBeNull();
  });
});

describe('WalletVerifyScreen', () => {
  it('takes the chain as the enum, signs, and offers another wallet', () => {
    const onSign = jest.fn();
    const onUseDifferentWallet = jest.fn();
    render(
      <WalletVerifyScreen
        walletAddress='0xabc'
        chainType={ChainType.EVM}
        walletProvider='MetaMask'
        walletConnector={{ icon: PNG }}
        isSigning={false}
        onSign={onSign}
        onUseDifferentWallet={onUseDifferentWallet}
        labels={verifyLabels}
      >
        <Text>Footer</Text>
      </WalletVerifyScreen>
    );
    expect(screen.getByText('0xabc')).toBeTruthy();
    expect(screen.getByText('Sign with Ethereum')).toBeTruthy();
    expect(screen.getByLabelText('MetaMask wallet')).toBeTruthy();
    expect(screen.UNSAFE_getByType(NativeImage).props.source.uri).toBe(PNG);
    expect(screen.getByText('Footer')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Sign Message'));
    expect(onSign).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByLabelText('Use a different wallet'));
    expect(onUseDifferentWallet).toHaveBeenCalledTimes(1);
  });

  it('is busy while signing and shows an error, with the Solana texts', () => {
    const onSign = jest.fn();
    render(
      <WalletVerifyScreen
        walletAddress='So1ana'
        chainType={ChainType.SOLANA}
        isSigning
        error='Cancelled'
        onSign={onSign}
        onUseDifferentWallet={() => {}}
        labels={verifyLabels}
      />
    );
    expect(screen.getByText('Signing...')).toBeTruthy();
    expect(screen.getByRole('alert')).toHaveTextContent('Cancelled');
    expect(screen.getByText('Sign with Solana')).toBeTruthy();
    const sign = screen.getByLabelText('Sign Message');
    expect(sign.props.accessibilityState.disabled).toBe(true);
    fireEvent.press(sign);
    expect(onSign).not.toHaveBeenCalled();
  });
});

describe('WalletDropdownMenu', () => {
  const address = '0x1234567890abcdef1234567890abcdef12345678';

  // The test renderer's `measureInWindow` never answers, and the kit's
  // Dropdown opens once its trigger is measured.
  beforeEach(() => {
    jest
      .spyOn(View.prototype, 'measureInWindow')
      .mockImplementation(callback => callback(0, 0, 100, 40));
  });
  afterEach(() => jest.restoreAllMocks());

  it('takes the status and chain as the enums, and a component as an icon', () => {
    const onClick = jest.fn();
    const Icon = () => <Text>ICON</Text>;
    render(
      <WalletDropdownMenu
        walletAddress={address}
        authStatus={AuthStatus.VERIFIED}
        chainType={ChainType.EVM}
        statusLabels={{ verified: 'Checked' }}
        menuItems={[
          { id: 'copy', label: 'Copy', icon: Icon, onClick },
          { id: 'sep', label: '', onClick: () => {}, separator: true },
          { id: 'out', label: 'Disconnect', onClick: () => {} },
        ]}
      />
    );
    expect(screen.getByText('0x1234...5678')).toBeTruthy();
    expect(screen.getByText('Checked')).toBeTruthy();
    // Named as the web's trigger is: by the wallet, its status and chain.
    expect(screen.queryByLabelText('Open menu')).toBeNull();
    const trigger = screen.getByLabelText('0x1234...5678 Checked EVM');
    expect(trigger.props.accessibilityRole).toBe('button');
    fireEvent.press(trigger);
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    expect(screen.getByText('ICON')).toBeTruthy();
    fireEvent.press(screen.getByText('Copy'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('falls back to its own status texts and leaves an unknown chain out', () => {
    render(
      <WalletDropdownMenu
        walletAddress={address}
        authStatus={AuthStatus.CONNECTED}
        chainType='unknown'
        menuItems={[]}
      />
    );
    expect(screen.getByText('Connected')).toBeTruthy();
    expect(screen.queryByText('EVM')).toBeNull();
    expect(screen.getByLabelText('0x1234...5678 Connected')).toBeTruthy();
  });
});
