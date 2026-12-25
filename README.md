![Toolnook](docs/assets/toolnook-logo.svg)

# Toolnook Frontend

**The AssetScope dashboard, for people who issue assets on Stellar.** Upload a bank statement and see which mints and burns do not match it.

| Page | What it shows |
| --- | --- |
| **Mints and burns** (`/issuance.html`) | Reads the asset's mints and burns from the network and pairs each one with a line of the statement: mints with no deposit, deposits used twice, money that arrived and was never minted. You can download the report. |
| **Balances** (`/`) | Compares three snapshots of one asset: on-chain, booked liabilities and reserves. |

The pages only display results. The checks are in [toolnook/contracts](https://github.com/toolnook/contracts), with the Soroban contract that prevents these problems, and requests go through [toolnook/backend](https://github.com/toolnook/backend).

## Run it

The dashboard needs the other two services. [Backend](https://github.com/toolnook/backend#run-assetscope) lists the three commands, and has one that starts everything with sample data.

To work on the pages alone, you need Go 1.23 or newer:

```bash
go run ./cmd/assetscope   # http://127.0.0.1:8090
```

The files are plain HTML, CSS and JavaScript in [`internal/assetscope/web`](internal/assetscope/web), with no build step, and are embedded in the program.

## DocForge

This repository also has DocForge, which turns annotated Soroban, TypeScript or Python source into a searchable static site:

```bash
go run ./cmd/docforge build -dir /path/to/your-contract -o ./generated-docs -name MyContract
go run ./cmd/docforge serve -d ./generated-docs
```

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md). Run the tests with `go test ./...`. [MIT License](LICENSE)
