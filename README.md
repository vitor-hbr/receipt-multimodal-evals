# Multimodal Evals: Receipt Data Extraction

A complete system for evaluating vision LLM performance on structured data extraction from receipt images. Uses **runtime evaluations**—deterministic checks that validate LLM outputs without using another LLM as a judge.

## Overview

This project extracts structured data from receipt images using [BAML](https://docs.boundaryml.com/) and a vision model (Gemini), then applies 6 mathematical/structural evaluation checks to validate the extraction quality.

### Key Features

- Multimodal extraction: Process receipt images to structured JSON
- Runtime evals: 6 deterministic validation checks (no LLM-as-judge)
- Automatic retry: Re-extracts on eval failure for improved accuracy
- Next.js dashboard: Interactive visualization of results
- Run comparison: Compare evaluation results across different runs/models

## Quick Start

### 1. Install Dependencies

```bash
bun install
```

### 2. Set Up Environment

Create a `.env` file with your API keys:

```bash
GEMINI_API_KEY=your_gemini_api_key
# Or for other providers:
# OPENAI_API_KEY=your_openai_api_key
# ANTHROPIC_API_KEY=your_anthropic_api_key
```

### 3. Generate BAML Client

```bash
bun run baml:generate
```

### 4. Download the Dataset

```bash
python load_cord_dataset.py
```

This downloads the CORD-v2 dataset (~2.2GB) containing 1,000 receipt images.

### 5. Run the Development Server

```bash
bun run dev
```

Open http://localhost:3000 to view the dashboard and run evaluations.

## Development

```bash
# Run development server
bun run dev

# Type checking
bun run typecheck

# Run tests
bun run test

# Lint
bun run lint

# Build for production
bun run build
```

## The 6 Runtime Evaluation Checks

These evaluations run **after** LLM extraction and use pure math/logic—no LLM involved:

### 1. Sum Validation

Verifies: `sum(transactions) + service_charge + tax + rounding - discount = grand_total`

### 2. Positive Values

Ensures all monetary values are non-negative (except `rounding` and `discount` which can be negative).

### 3. Subtotal Consistency

When a subtotal is present: `sum(transaction totals) = subtotal`

### 4. Unit Price Accuracy

For each line item: `(unit_price - unit_discount) * quantity = total_price`

### 5. Grand Total Calculation

Verifies: `subtotal + service_charge + tax + rounding - discount = grand_total`

### 6. Data Completeness

Checks that required fields are present:

- Non-empty `transactions` list
- `grand_total` exists
- Each transaction has: `item_name`, `quantity`, `unit_price`, `total_price`

## Project Structure

```
multimodal-evals/
├── baml_src/                    # BAML function definitions
│   ├── clients.baml             # LLM client configurations
│   ├── generators.baml          # Code generation settings
│   └── receipts.baml            # Receipt extraction schema & prompts
├── baml_client/                 # Auto-generated BAML client (don't edit)
├── src/
│   ├── app/                     # Next.js app router
│   │   ├── api/                 # API routes
│   │   │   └── evaluations/     # Evaluation endpoints
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/              # React components
│   │   ├── dashboard/           # Dashboard components
│   │   └── ui/                  # Reusable UI components
│   ├── hooks/                   # React hooks
│   ├── lib/
│   │   ├── evaluator/           # Evaluation logic
│   │   │   └── checks/          # Individual evaluation checks
│   │   ├── storage/             # Results storage
│   │   ├── types.ts             # TypeScript types
│   │   └── config.ts            # Configuration
│   └── test/                    # Test setup
├── data/
│   └── cord-v2/                 # Downloaded dataset
│       └── images_and_metadata/
├── results/                     # Saved evaluation runs
├── load_cord_dataset.py         # Dataset download script
├── package.json
└── README.md
```

## API Endpoints

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/evaluations` | GET | List all evaluation runs |
| `/api/evaluations` | POST | Start a new evaluation run |
| `/api/evaluations/[runId]` | GET | Get results for a specific run |
| `/api/evaluations/[runId]` | DELETE | Delete a run |
| `/api/evaluations/[runId]/stream` | GET | SSE stream for evaluation progress |
| `/api/images` | GET | Serve receipt images |

## Dashboard Features

The Next.js dashboard provides:

| Tab | Description |
| --- | --- |
| **Analysis** | Bar charts showing pass/fail rates by evaluation check |
| **Detailed Results** | Per-receipt breakdown with images, extracted JSON, and eval outcomes |
| **Compare Runs** | Side-by-side comparison across multiple evaluation runs |

## Dataset: CORD-v2

This project uses the [CORD-v2 dataset](https://huggingface.co/datasets/naver-clova-ix/cord-v2) for receipt understanding:

- **1,000 receipt images** (864x1296 pixels)
- **Structured annotations** with menu items, prices, and totals
- **3 splits**: train (800), validation (100), test (100)

### Citation

```bibtex
@article{park2019cord,
  title={CORD: A Consolidated Receipt Dataset for Post-OCR Parsing},
  author={Park, Seunghyun and Shin, Seung and Lee, Bado and Lee, Junyeop and Surh, Jaeheung and Seo, Minjoon and Lee, Hwalsuk},
  journal={Document Intelligence Workshop at NeurIPS 2019},
  year={2019}
}
```

## Why Runtime Evals?

Traditional LLM evaluation often uses another LLM to judge outputs ("LLM-as-judge"). This approach has drawbacks:

- **Expensive**: Doubles API costs
- **Non-deterministic**: Different runs may give different scores
- **Circular reasoning**: Using LLMs to validate LLMs

**Runtime evals** solve this by using deterministic checks:

- Mathematical validation (do the numbers add up?)
- Schema validation (are required fields present?)
- Consistency checks (do related values agree?)

This is especially powerful for structured extraction tasks where the output has inherent mathematical relationships.
