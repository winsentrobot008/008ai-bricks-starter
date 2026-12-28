# Security Policy

## Supported versions

Security fixes are applied to the latest `main` branch.

## Reporting a vulnerability

Please report vulnerabilities privately through your hosting platform's security advisory feature (for example, GitHub Security Advisories on the published repository). Do not open a public issue for a suspected vulnerability and do not include credentials, personal data or customer records in a report.

Include:

- a short description of the issue and affected paths;
- reproduction steps or a proof of concept using placeholder data;
- the potential impact and any suggested mitigation.

We aim to acknowledge reports within a few business days and will coordinate disclosure after a fix is available.

## Scope

In scope:

- authentication or signature-verification mistakes in the payment templates;
- exposure of secrets through client bundles, logs or error responses;
- bypasses of the currency validation or language-resolution contracts;
- injection or traversal issues in the scaffold CLI or gate scripts.

Out of scope:

- vulnerabilities in third-party providers (Stripe, PayPal, Next.js, React) — report those upstream;
- issues that require a compromised local machine or leaked repository credentials;
- missing production configuration in the example templates (placeholders are intentional).

## Handling secrets

- Keep server credentials in `.env.local` or your deployment secret store; never commit them.
- `npm run check:secrets` scans the tree for common key formats, absolute paths and connection strings, and reports only rule names and file counts.
- Rotate any credential immediately if it was ever committed or shared.
