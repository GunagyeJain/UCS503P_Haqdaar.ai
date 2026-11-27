# Final evaluation report

LaTeX source of the Haqdaar.ai final report, written with the department's `tietreport.cls`
template. It follows the template's four chapters: Introduction, Methodology and Design, Results
and Evaluation, and Conclusion. The [mid-semester report](../project-report-prototype-stage/Mid_Semester_Evaluation_Report.pdf)
is its baseline.

| File | Contents |
|---|---|
| `main.tex` | the report |
| `references.bib` | bibliography (biblatex + biber) |
| `tietreport.cls` | department template class (unchanged) |
| `figures/` | mid-semester design diagrams, as-built diagrams and screenshots of the live system |
| `Final_Evaluation_Report_LaTeX.zip` | the same files, ready to upload to Overleaf |

## Build

- **Overleaf:** New Project → Upload Project → choose `Final_Evaluation_Report_LaTeX.zip`. Keep the
  compiler on pdfLaTeX and press Recompile; Overleaf runs biber for the bibliography.
- **Locally:** `latexmk -pdf main.tex`, or run `pdflatex main`, `biber main`, `pdflatex main` and
  `pdflatex main` in that order.

The measurements, test results and screenshots in the report were taken on 27 November 2026 from the
deployed system (https://haqdaarai.vercel.app).
