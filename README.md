# exportToExcel PCF

`exportToExcel` is a Power Apps Component Framework (PCF) control that exports JSON data to an Excel `.xlsx` workbook. It is designed for Canvas Apps, but the control can also be used by model-driven app custom controls where a text property can be supplied.

The control:

- Parses `dataToExport` as JSON.
- Supports a simple array-of-objects format.
- Supports a configured `headers`/`rows` format with optional column widths.
- Supports an optional report heading merged across all columns.
- Creates a blue header row with white bold text.
- Adds thin black borders to every populated cell.
- Wraps text and calculates row height for wrapped content.
- Downloads the workbook using `FileName + ".xlsx"`.

---

## Repository structure

```text
exportToExcel/
├── README.md
├── exportexcel/
│   ├── exportexcel.pcfproj
│   ├── package.json
│   ├── pcfconfig.json
│   ├── tsconfig.json
│   └── excelexport/
│       ├── ControlManifest.Input.xml
│       └── index.ts
└── solution/
    ├── solution.cdsproj
    ├── Other/
    │   ├── Solution.xml
    │   ├── Customizations.xml
    │   └── Relationships.xml
    └── bin/Release/
        ├── solution-managed.zip
        └── solution-unmanaged.zip
```

The PCF source is under `exportexcel/excelexport`. The `solution` project references the PCF project and packages it into a Dataverse solution.

---

## Requirements

- Windows PowerShell or Command Prompt.
- Node.js and npm.
- .NET SDK.
- Power Platform CLI (`pac`) installed and available on `PATH`.
- A Dataverse/Power Apps environment for deployment.
- A publisher prefix for the target organization.

Check the tools:

```powershell
node --version
npm --version
dotnet --version
pac help
```

The older PCF toolchain used by this project requires the legacy OpenSSL provider on current Node.js versions. Use:

```powershell
$env:NODE_OPTIONS='--openssl-legacy-provider'
```

The environment variable is required for the current Node.js build/start commands in this repository.

---

## Install dependencies

From the repository root:

```powershell
cd C:\Users\dsrin\source\repos\PCF\exportToExcel\exportexcel
npm install --legacy-peer-deps
```

The project uses:

- `exceljs` for workbook creation and cell styles.
- `xlsx` and `xlsx-style` from the original project dependencies.
- `pcf-scripts` and `pcf-start` for PCF build and local harness.

`exceljs` is the library currently used by the export implementation.

---

## Build the PCF control

```powershell
cd C:\Users\dsrin\source\repos\PCF\exportToExcel\exportexcel
$env:NODE_OPTIONS='--openssl-legacy-provider'
npm run build
```

A successful build creates:

```text
exportexcel\out\controls\excelexport\bundle.js
```

The build validates the manifest, generates manifest types, compiles TypeScript, bundles dependencies, and writes build outputs.

For a clean rebuild:

```powershell
npm run clean
npm run build
```

---

## Test locally with the PCF harness

```powershell
cd C:\Users\dsrin\source\repos\PCF\exportToExcel\exportexcel
$env:NODE_OPTIONS='--openssl-legacy-provider'
npm start watch
```

Wait for:

```text
Serving ...\out\controls\excelexport at http://127.0.0.1:8181
Ready for changes
```

Open:

```text
http://127.0.0.1:8181
```

The harness may require a regular Windows browser because integrated browser or sandbox networking may not reach host loopback.

In the harness:

1. Set `dataToExport`.
2. Set `FileName`, for example `testExport`.
3. Set button properties.
4. Click the control.
5. Open the downloaded `.xlsx`.

`FileName` automatically receives `.xlsx`. If `FileName` is `testExport`, the downloaded file is `testExport.xlsx`.

---

## Control properties

| Property | Purpose | Example |
|---|---|---|
| `dataToExport` | JSON string containing export data | See JSON examples below |
| `ButtonText` | Button text | `Export to Excel` |
| `FileName` | Download filename without `.xlsx` | `testExport` |
| `ButtonHeight` | Button height in pixels | `60` |
| `TextColor` | Button text color | `white` |
| `TextSize` | Button text size | `15px` |
| `Font` | Button font family | `verdana` |
| `BackgroundColor` | Button background color | `Purple` |

The control expects `dataToExport` to be a JSON string. In Canvas Apps, bind the property to a text expression that produces JSON.

---

## Supported JSON formats

### 1. Simple array of objects

```json
[
  {"Name":"Alice","Department":"Sales","Amount":1250,"Active":true},
  {"Name":"Bob","Department":"IT","Amount":980,"Active":true}
]
```

Behavior:

- The first object determines the initial column order.
- Object keys become column headers.
- Every column receives the ExcelJS default width `9`.
- The first row is the blue header.

### 2. Configured headers and rows

```json
{
  "headers": [
    {"name":"Line","width":8},
    {"name":"Description","width":55},
    {"name":"Quantity","width":10},
    {"name":"Unit Price","width":12},
    {"name":"Line Total","width":12}
  ],
  "rows": [
    {
      "Line":1,
      "Description":"Enterprise consulting services for requirements discovery and solution design",
      "Quantity":8,
      "Unit Price":125,
      "Line Total":1000
    }
  ]
}
```

Rules:

- `headers` is an array of header definitions.
- `rows` is an array of row objects.
- `name` is the header text and also the row-object key.
- `width` is optional.
- `width` is an Excel column-width unit.
- Missing, zero, negative, or non-number widths use default width `9`.
- Header order follows the `headers` array.
- Row object keys should match header names.

### 3. Optional report heading

```json
{
  "heading": "2026 Financial report",
  "headers": [
    {"name":"Line","width":8},
    {"name":"Description","width":55},
    {"name":"Quantity","width":10},
    {"name":"Unit Price","width":12},
    {"name":"Line Total","width":12}
  ],
  "rows": [
    {"Line":1,"Description":"Example line item","Quantity":1,"Unit Price":100,"Line Total":100}
  ]
}
```

Rules:

- `heading` is optional.
- If omitted or blank, no heading row is added.
- The heading is merged across all configured columns.
- The heading is center aligned.
- The heading uses the blue header fill and white bold text.
- The heading row height is 25.
- The column header row follows the heading row.

The heading only applies to the configured `headers`/`rows` format.

---

## Workbook formatting

The export applies:

- Blue header fill: `FF0000FF`.
- White bold header text: `FFFFFFFF`.
- Thin black borders: `FF000000`.
- Wrapped text in every populated cell.
- Vertical middle alignment.
- Header row height 20.
- Heading row height 25.
- Data row height calculated from estimated wrapped lines.
- ExcelJS default width 9 for columns without a valid width.

Row height is estimated using text length and column width. Explicit newline characters are also counted. Excel/ExcelJS does not always perform reliable auto-fit on imported wrapped rows, so explicit row height is used.

---

## Publisher prefix and organization identity

The current repository uses the example prefix/namespace `contoso`.

Current locations:

- `exportexcel/excelexport/ControlManifest.Input.xml`:
  ```xml
  <control namespace="contoso" constructor="excelexport" ...>
  ```
- `solution/Other/Solution.xml`:
  ```xml
  <UniqueName>contoso</UniqueName>
  <CustomizationPrefix>contoso</CustomizationPrefix>
  ```
- The generated control identity is based on namespace and constructor.

For a target organization, update the publisher prefix to the organization's customization prefix.

Example organization prefix:

```text
acme
```

Change:

1. `ControlManifest.Input.xml` namespace:
   ```xml
   <control namespace="acme" constructor="excelexport" ...>
   ```
2. `solution/Other/Solution.xml` publisher:
   ```xml
   <UniqueName>acme</UniqueName>
   <LocalizedName description="acme" languagecode="1033" />
   <Description description="acme" languagecode="1033" />
   <CustomizationPrefix>acme</CustomizationPrefix>
   ```
3. The organization publisher's actual customization prefix must match the organization.

The prefix must normally be 2-8 lowercase letters. Confirm the actual prefix in Power Apps:

```text
Power Apps → Solutions → Publishers → target publisher → Prefix
```

Do not change the namespace only in the manifest and leave the solution publisher unchanged. The control identity and solution publisher should agree with the target organization.

If the organization already has a publisher, use that publisher's prefix rather than creating a new one.

---

## Authenticate PAC CLI

Get the Dataverse environment URL from the target Power Apps environment.

```powershell
pac auth create --name exportToExcel --url https://YOUR-ORG.crm.dynamics.com
```

Select the authentication flow and sign in with an account that can import solutions.

Verify:

```powershell
pac auth list
pac org who
```

`pac org who` should show the target organization.

To select another profile:

```powershell
pac auth select --name exportToExcel
```

---

## Build a solution with PAC CLI

There are two valid workflows.

### Workflow A: PAC solution project + dotnet build

This is the workflow used by the existing `solution/solution.cdsproj`.

1. Update the control namespace and solution publisher prefix.
2. Build the PCF:
   ```powershell
   cd C:\Users\dsrin\source\repos\PCF\exportToExcel\exportexcel
   $env:NODE_OPTIONS='--openssl-legacy-provider'
   npm run build
   ```
3. Build the solution:
   ```powershell
   cd C:\Users\dsrin\source\repos\PCF\exportToExcel\solution
   dotnet build solution.cdsproj -c Release
   ```
4. Find the generated ZIP:
   ```text
   solution\bin\Release\solution.zip
   ```

The existing solution project writes to `solution.zip`. The project output package type is controlled by `/p:SolutionPackageType`.

To create separate managed and unmanaged deployment files, build sequentially and copy the output:

```powershell
cd C:\Users\dsrin\source\repos\PCF\exportToExcel\solution

dotnet build solution.cdsproj -c Release /p:SolutionPackageType=Managed
Copy-Item bin\Release\solution.zip bin\Release\solution-managed.zip -Force

dotnet build solution.cdsproj -c Release /p:SolutionPackageType=Unmanaged
Copy-Item bin\Release\solution.zip bin\Release\solution-unmanaged.zip -Force
```

The separate files are:

```text
solution\bin\Release\solution-managed.zip
solution\bin\Release\solution-unmanaged.zip
```

The managed ZIP has `<Managed>1</Managed>` in its root `solution.xml`. The unmanaged ZIP has `<Managed>0</Managed>`.

Build sequentially. Do not run managed and unmanaged builds in parallel because both write to `bin\Release\solution.zip`.

The existing project also contains:

```xml
<ProjectReference Include="..\exportexcel\exportexcel.pcfproj" />
```

This reference makes the solution project include the PCF control.

### Automated batch build with prefix and version updates

The repository root contains:

```text
build-solutions.bat
build-solutions.ps1
```

The batch file does not accept a publisher prefix. It uses the existing manifest namespace and existing solution publisher settings:

```powershell
cd C:\Users\dsrin\source\repos\PCF\exportToExcel
.\build-solutions.bat
```

For an explicit solution version:

```powershell
.\build-solutions.bat 1.2.3.4
```

On a default build, the script:

1. Retains the existing PCF manifest namespace.
2. Retains the existing solution publisher settings.
3. Increments the control manifest patch version.
4. Increments the solution version patch.
5. Builds the PCF control.
6. Builds a managed solution.
7. Copies it to `solution-managed.zip`.
8. Builds an unmanaged solution.
9. Copies it to `solution-unmanaged.zip`.

The control version starts with three parts, for example `0.0.1` to `0.0.2`.

The solution version is normalized to four parts. Existing `1.0` becomes `1.0.0.1` on the first default build, then `1.0.0.2`, and so on.

The control manifest version still increments on every build. The explicit solution version only controls the solution `Version` element.

An explicit solution version must be greater than the current solution version. Reusing the current version is rejected.

The script uses `--openssl-legacy-provider` for the Node.js build.

The script builds managed and unmanaged sequentially because both write to the temporary:

```text
solution\bin\Release\solution.zip
```

The final files are:

```text
solution\bin\Release\solution-managed.zip
solution\bin\Release\solution-unmanaged.zip
```

The script does not update the publisher prefix or `CustomizationOptionValuePrefix`. Update the target organization's namespace/publisher settings manually in `ControlManifest.Input.xml` and `solution/Other/Solution.xml` before building.

### Workflow B: Create a PAC solution project

Use this workflow to create a new PAC solution project for the target organization.

```powershell
cd C:\Users\dsrin\source\repos\PCF\exportToExcel
mkdir pac-solution
cd pac-solution
pac solution init --publisher-name acme --publisher-prefix acme
pac solution add-reference --path ..\exportexcel
dotnet build -c Release
```

`--publisher-name` is the publisher's unique name.
`--publisher-prefix` is the organization's customization prefix.

The control namespace must still match the organization's prefix. Update `ControlManifest.Input.xml` before `dotnet build`.

After build, locate the generated solution ZIP under:

```text
pac-solution\bin\Release\
```

The PAC solution project workflow uses `dotnet build` to generate the solution package. `pac solution pack` is a separate operation for unpacked solution folders.

### Workflow C: PAC solution pack on an unpacked solution folder

`pac solution pack` packs an unpacked solution source folder into a ZIP.

Example:

```powershell
pac solution pack `
  --folder C:\Users\dsrin\source\repos\PCF\exportToExcel\solution `
  --zipfile C:\Users\dsrin\source\repos\PCF\exportToExcel\solution\bin\Release\solution-managed.zip `
  --packagetype Managed
```

For unmanaged:

```powershell
pac solution pack `
  --folder C:\Users\dsrin\source\repos\PCF\exportToExcel\solution `
  --zipfile C:\Users\dsrin\source\repos\PCF\exportToExcel\solution\bin\Release\solution-unmanaged.zip `
  --packagetype Unmanaged
```

For both:

```powershell
pac solution pack `
  --folder C:\Users\dsrin\source\repos\PCF\exportToExcel\solution `
  --zipfile C:\Users\dsrin\source\repos\PCF\exportToExcel\solution\bin\Release\solution-both.zip `
  --packagetype Both
```

The source folder passed to `pac solution pack` must be an unpacked solution folder containing `Other\Solution.xml`. The existing `solution` folder is a Dataverse solution project/source folder, but `pac solution pack` should be used with a valid unpacked solution source folder.

For the existing `solution.cdsproj`, `dotnet build solution.cdsproj` is the reliable build command.

---

## PAC solution commands

Useful commands:

```powershell
pac solution init --publisher-name acme --publisher-prefix acme
pac solution add-reference --path C:\path\to\exportexcel
pac solution pack --folder C:\path\to\unpacked-solution --zipfile C:\path\to\solution.zip --packagetype Managed
pac solution unpack --zipfile C:\path\to\solution.zip --folder C:\path\to\unpacked-solution
pac solution list
```

Run:

```powershell
pac solution help
pac solution pack help
pac solution init help
pac solution add-reference help
```

for the exact options supported by your installed PAC CLI version.

---

## Import the solution

1. Open Power Apps.
2. Select the target environment.
3. Open **Solutions**.
4. Select **Import solution**.
5. Upload the generated ZIP.
6. Review publisher and solution details.
7. Complete the import.
8. Open **Solutions → exportToExcel solution → Components**.
9. Confirm `contoso.excelexport` or the target-prefix control is present.

Managed solution:

- Recommended for production deployment.
- Cannot normally be edited in the target environment.
- Upgrade/uninstall behavior follows Dataverse managed solution rules.

Unmanaged solution:

- Suitable for development.
- Components can be edited in the target environment.
- Not recommended for production.

---

## Add the control to a Canvas App

1. Open the Canvas App.
2. Enable the PCF control in the app if required.
3. Insert the custom control.
4. Bind `dataToExport` to a text expression that produces JSON.
5. Set `FileName`.
6. Set button properties.
7. Test the export.

Canvas Apps may require the JSON text to be created using `JSON(...)`, `Concatenate(...)`, or another text expression.

The control's `dataToExport` property is `SingleLine.Text`, so the JSON must be a string.

---

## 20-line invoice test data

Use this configured format:

```json
{
  "heading":"2026 Financial report",
  "headers":[
    {"name":"Line","width":8},
    {"name":"Description","width":55},
    {"name":"Quantity","width":10},
    {"name":"Unit Price","width":12},
    {"name":"Line Total","width":12}
  ],
  "rows":[
    {"Line":1,"Description":"Enterprise consulting services for requirements discovery and solution design","Quantity":8,"Unit Price":125,"Line Total":1000},
    {"Line":2,"Description":"Server installation, operating system setup, and initial configuration","Quantity":2,"Unit Price":450,"Line Total":900},
    {"Line":3,"Description":"Annual software licenses for the finance and operations teams","Quantity":12,"Unit Price":95,"Line Total":1140},
    {"Line":4,"Description":"Cloud hosting and infrastructure for the production environment","Quantity":3,"Unit Price":210,"Line Total":630},
    {"Line":5,"Description":"Customer and transaction data migration from the legacy system","Quantity":1,"Unit Price":1750,"Line Total":1750},
    {"Line":6,"Description":"On-site administrator and end-user training workshops","Quantity":4,"Unit Price":300,"Line Total":1200},
    {"Line":7,"Description":"Priority technical support during the first three months","Quantity":10,"Unit Price":85,"Line Total":850},
    {"Line":8,"Description":"Automated backup configuration and restore verification","Quantity":6,"Unit Price":65,"Line Total":390},
    {"Line":9,"Description":"Comprehensive application and infrastructure security audit","Quantity":1,"Unit Price":2200,"Line Total":2200},
    {"Line":10,"Description":"REST API integration with the customer relationship management platform","Quantity":14,"Unit Price":110,"Line Total":1540},
    {"Line":11,"Description":"Technical documentation, administrator guide, and release notes","Quantity":5,"Unit Price":180,"Line Total":900},
    {"Line":12,"Description":"Functional, regression, integration, and performance testing","Quantity":18,"Unit Price":75,"Line Total":1350},
    {"Line":13,"Description":"Production deployment, validation, and rollback preparation","Quantity":2,"Unit Price":500,"Line Total":1000},
    {"Line":14,"Description":"Application monitoring, alerting, and performance dashboard setup","Quantity":6,"Unit Price":120,"Line Total":720},
    {"Line":15,"Description":"Custom management report with filters and export functionality","Quantity":1,"Unit Price":950,"Line Total":950},
    {"Line":16,"Description":"Mobile application development for field staff and supervisors","Quantity":20,"Unit Price":90,"Line Total":1800},
    {"Line":17,"Description":"Database indexing, query optimization, and tuning services","Quantity":3,"Unit Price":400,"Line Total":1200},
    {"Line":18,"Description":"Corporate email domain, mailbox, and security configuration","Quantity":4,"Unit Price":160,"Line Total":640},
    {"Line":19,"Description":"Network firewall, VPN, and secure remote access configuration","Quantity":2,"Unit Price":650,"Line Total":1300},
    {"Line":20,"Description":"Project coordination, status reporting, and stakeholder meetings","Quantity":9,"Unit Price":140,"Line Total":1260}
  ]
}
```

Expected worksheet:

- Heading `2026 Financial report` merged across five columns.
- Blue column headers.
- 20 invoice rows.
- Description column width 55.
- Wrapped descriptions.
- Thin borders.

---

## Troubleshooting

### `pcf-scripts` is not recognized

Dependencies are missing.

```powershell
cd C:\Users\dsrin\source\repos\PCF\exportToExcel\exportexcel
npm install --legacy-peer-deps
```

### OpenSSL unsupported error

Use:

```powershell
$env:NODE_OPTIONS='--openssl-legacy-provider'
```

before `npm run build` or `npm start`.

### Harness shows `-102` / connection refused

- Confirm `npm start watch` is still running.
- Confirm it printed `Ready for changes`.
- Confirm it printed `Serving ... at http://127.0.0.1:8181`.
- Test:
  ```powershell
  Test-NetConnection 127.0.0.1 -Port 8181
  ```
- `TcpTestSucceeded` should be `True`.
- Integrated browser pages may be isolated from host loopback; use regular Windows Chrome/Edge.

### JSON parse error

`dataToExport` must be valid JSON. Check:

- Double quotes around property names.
- No trailing commas.
- No unescaped quotes.
- The complete JSON is passed as a string.

### Header width not applied

- Width must be a positive number.
- Width is an Excel column-width unit, not pixels.
- Missing or invalid width uses default 9.
- For configured format, the header name must match the row-object key.

### Wrapped text not visible

- The control calculates explicit row height.
- Open the downloaded workbook in Excel.
- Confirm `wrapText` is enabled in the cell format.
- Very long text may require a larger width or may still require manual row-height adjustment.

### Solution build warnings NU1900

NU1900 can indicate vulnerability-data access was denied. It may be a warning rather than a build error. A solution build with 0 errors can still succeed.

### PAC prefix mismatch

Update:

- `ControlManifest.Input.xml` namespace.
- `solution/Other/Solution.xml` publisher `UniqueName`, localized names, description, and `CustomizationPrefix`.
- Any PAC solution project publisher configuration.

The target organization publisher prefix should be the organization's actual customization prefix.

---

## Technical notes

- Control namespace: `contoso`.
- Constructor: `excelexport`.
- Manifest version: `0.0.1`.
- Control type: standard.
- Main source: `exportexcel/excelexport/index.ts`.
- Manifest: `exportexcel/excelexport/ControlManifest.Input.xml`.
- Workbook library: ExcelJS 4.4.0.
- Workbook sheet name: `data`.
- Workbook file type: `.xlsx`.
- Default ExcelJS column width: 9.
- Header fill: blue.
- Header font: white bold.
- Border: thin black.
- Heading: optional, merged, center aligned.
- Heading fill/font: blue with white bold text.
- `dataToExport` is parsed using `JSON.parse`.
- The control currently uses browser `Blob`, `URL.createObjectURL`, and an anchor download.
- The control is not a server-side export and does not upload data.
- Excel workbook generation happens in the browser.
- JSON data must remain valid and reasonably sized for browser memory.

---

## Deployment checklist

- [ ] Update organization publisher prefix.
- [ ] Update control manifest namespace.
- [ ] Update solution publisher details.
- [ ] Authenticate PAC CLI to the target organization.
- [ ] Run `pac org who`.
- [ ] Restore npm dependencies.
- [ ] Build PCF control.
- [ ] Build solution.
- [ ] Create separate managed and unmanaged ZIPs.
- [ ] Verify solution ZIP contains `contoso.excelexport` or target-prefix control.
- [ ] Import managed solution into target environment.
- [ ] Add control to Canvas App.
- [ ] Test simple array JSON.
- [ ] Test configured headers/rows JSON.
- [ ] Test optional heading.
- [ ] Test missing width default 9.
- [ ] Test 20-line invoice data.
- [ ] Confirm blue header, borders, wrap, heading, and column widths.
