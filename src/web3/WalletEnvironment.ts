/**
 * Where the environment can find wallets, for a connect screen's list.
 *
 * The same three names and signatures as `@sudobility/components/web3`, so
 * shared code asks without a platform file. A phone has no browser
 * extensions and no browser wallet: wallets connect through WalletConnect
 * (or whatever connectors the app configures), so the answer here is "none"
 * unless the app registers a detector (an app that embeds a wallet, a
 * desktop target with one).
 */
export interface WalletEnvironment {
  /** Browser extensions can provide a wallet (desktop Chrome, Firefox, Edge). */
  supportsExtensions: boolean;
  /** The browser itself has a wallet (Brave, Opera). */
  hasBuiltInWallet: boolean;
}

export type WalletEnvironmentDetector = () => WalletEnvironment;

let registered: WalletEnvironmentDetector | null = null;

/** Registers the app's own detection; `null` restores "none". */
export function setWalletEnvironmentDetector(
  detector: WalletEnvironmentDetector | null
): void {
  registered = detector;
}

export function detectWalletEnvironment(): WalletEnvironment {
  if (registered) return registered();
  return { supportsExtensions: false, hasBuiltInWallet: false };
}
