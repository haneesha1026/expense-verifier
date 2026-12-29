# Smart Expense Verifier

A receipt-processing and expense-tracking project that combines a React/TypeScript frontend, Python FastAPI service, and AWS components for receipt storage and extraction.

> **Project status:** This repository contains frontend, API, AWS Lambda, and CloudFormation source files. The deployment and end-to-end workflow have not yet been verified from this repository snapshot. Treat the setup notes below as an architecture and source-code guide, not a claim that a live demo is currently available.

## Overview

The project is intended to help users manage receipt information by uploading receipt files, extracting data, and retrieving processed receipt records.

The repository includes code and configuration for:

- A React and TypeScript user interface with pages for login, registration, dashboard, expense entry, profile, and receipt details.
- A FastAPI endpoint for retrieving receipt records from DynamoDB.
- AWS Lambda receipt-processing code that uses Amazon Textract to analyse uploaded images and PDFs.
- AWS S3 for receipt-file storage.
- Amazon DynamoDB for processed receipt metadata.
- Amazon Cognito and AWS Amplify configuration for authentication and frontend integration.
- An AWS CloudFormation template describing infrastructure resources and API Gateway integration.

## Architecture

```mermaid
flowchart TD
    A[User] --> B[React + TypeScript frontend]
    B --> C[Amazon Cognito / Amplify]
    B --> D[Amazon S3 receipt storage]
    D --> E[AWS Lambda]
    E --> F[Amazon Textract]
    E --> G[Amazon DynamoDB]
    B --> H[FastAPI receipt API]
    H --> G
    I[AWS CloudFormation] -. provisions .-> D
    I -. provisions .-> E
    I -. provisions .-> G
    I -. provisions .-> C
```

The diagram describes the intended components represented in the source tree. Actual deployed connections and permissions should be verified in the target AWS account.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Material UI, React Router |
| Backend API | Python, FastAPI, Uvicorn, Boto3 |
| Receipt extraction | Amazon Textract |
| Cloud storage | Amazon S3 |
| Data storage | Amazon DynamoDB |
| Authentication | Amazon Cognito, AWS Amplify |
| Infrastructure | AWS CloudFormation, API Gateway, AWS Lambda |
| Version control | Git, GitHub |

## Repository structure

The current repository contains exported source folders with timestamped names:

- `src-20250927T052144Z-1-001/` — React/TypeScript application source.
- `public-20250927T051534Z-1-001/` — frontend public assets.
- `python-api-20250927T052135Z-1-001/python-api/` — FastAPI application and requirements.
- `lambda-20250927T051526Z-1-001/lambda/` — receipt-processing and receipt-retrieval Lambda functions.
- `cloudformation-20250927T051525Z-1-001/cloudformation/` — CloudFormation template.
- `aws-config-20250927T053524Z-1-001/aws-config/` — AWS service configuration templates.
- `package.json` — frontend dependency manifest.

The timestamped export folders and the Python bytecode cache currently in the repository are cleanup items. A future maintenance pass should move the frontend into a conventional `src/` and `public/` layout, keep the API in a clearly named backend directory, and remove generated cache files.

## API

The FastAPI source currently defines:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Basic API status response |
| GET | `/health` | Reports DynamoDB connectivity and table information |
| GET | `/get-receipt?userId=...&receiptId=...` | Retrieves a receipt record |

The API source expects AWS access through the runtime environment and a DynamoDB table. Before production use, replace wildcard CORS settings with the exact frontend origin, avoid logging receipt contents or user identifiers, use least-privilege IAM roles, and return non-sensitive error messages.

## Local development

The repository currently has a non-standard exported frontend folder layout. The root `package.json` uses Create React App scripts, but the source and public folders are nested under timestamped directories. Therefore, the frontend is **not documented as a verified one-command root-level start** yet; reorganise the folders and confirm the build before publishing run instructions.

For the FastAPI service, the source and dependency file are located at:

```text
python-api-20250927T052135Z-1-001/python-api/
```

After confirming the environment variables and AWS access, install its dependencies and run Uvicorn from that directory:

```bash
pip install -r requirements.txt
uvicorn app:app --reload
```

Required configuration includes the AWS region and DynamoDB table name. Prefer an attached IAM role (for example, on an AWS compute service) over long-lived access keys. For local development, use a local AWS profile or environment variables kept out of Git.

## Security and deployment notes

- Never commit AWS access keys, secret keys, passwords, tokens, or real receipt data.
- Use IAM roles and least-privilege policies.
- Restrict CORS to trusted frontend origins.
- Do not expose full DynamoDB scans, receipt contents, or sensitive error details in logs or API responses.
- Review the CloudFormation template and update deprecated runtimes and resource settings before deployment.
- Verify authentication and user-level access controls before exposing receipt APIs publicly.
- Keep environment-specific resource identifiers and configuration outside reusable application code where practical.

## Next improvements

1. Standardise the repository folder structure and remove generated Python cache files.
2. Add a reproducible frontend and backend setup.
3. Add automated tests for receipt extraction and API behaviour.
4. Add safe sample receipt data and screenshots (never real personal receipts).
5. Validate the CloudFormation template and update unsupported/deprecated runtime settings.
6. Test the complete upload → extraction → storage → retrieval workflow in a dedicated AWS environment.
