# Tailor Invoice

USDC invoices for a tailor in Ogbomosho. **Built on Arc** (testnet).

Live: https://tailor-invoice.vercel.app

1. Tailor signs in with a wallet (or types the address) and creates an invoice.
2. Customer opens the link and pays in USDC.
3. The invoice shows **PAID**.

## How PAID is checked
A USDC transfer to the tailor, amount at least the invoice, with the invoice ID appended to the call data. No backend, no custom contract.

## Checked
- Arc testnet RPC accepts the transfer with the appended ID (gas estimate) and the log search.
- Live site in Chrome with a fake wallet: sign-in, invoice creation, payment request, "Not paid yet" from the real chain.
- PAID screen with a simulated chain response.

## Not checked
- A real signed payment from a real wallet.
- A real phone and the MetaMask app link.
- `test/e2e.cjs` has not completed a run (headless Chrome timed out on the build PC).

## Limits
- Testnet only.
- Invoice list is stored in the browser.
- Anyone can make a link with their own address: confirm the address with the tailor before paying.
- Sign-in is a wallet connection, not a passkey.
