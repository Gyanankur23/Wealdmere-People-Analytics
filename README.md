# Wealdmere Group People Analytics: Year-End Review

January 2024 to September 2026

This dataset is synthetic. Wealdmere Group is a fictional UK home and living retailer, and every colleague, site, survey response and figure in this dataset was simulated for a training challenge. No real employer, employee or survey is described. Town and region names are real places used for familiarity only. Pay rates are set above the published UK National Living Wage for each year, and turnover, absence, time to hire and the gender pay gap are centred on published UK benchmarks so the scale feels realistic. Do not cite these figures as evidence about any real organisation or about UK workforce trends.

Suggested chart footer: "Synthetic data, DataDNA December 2026 challenge."

## Background

In April 2025 Wealdmere introduced the Store Rota and Pay Reset for store colleagues: rotas published four weeks ahead, a guaranteed minimum of 16 contracted hours for part-time store colleagues, and store colleague pay moved above the National Living Wage uprating. Distribution centres, the contact centre and head office did not take part in the reset.

Period covered: 2024-01-01 to 2026-09-30 (33 months), with monthly workforce snapshots at each month end.

## What is in this pack

- `README.md`: this file
- `CHALLENGE_BRIEF.md`: the challenge, analysis areas and deliverables
- `docs/DATA_DICTIONARY.md`: every table and column, with units and allowed values
- `data/dim_date.csv`: 1,004 rows, one row per calendar day
- `data/dim_location.csv`: 64 rows, one row per site
- `data/dim_grade.csv`: 8 rows, one row per grade
- `data/dim_job.csv`: 57 rows, one row per job
- `data/dim_employee.csv`: 5,492 rows, one row per colleague employed at any time in the window
- `data/fact_headcount_monthly.csv`: 94,223 rows, one row per colleague per calendar month in which the colleague was employed on at least one day
- `data/fact_recruitment.csv`: 2,921 rows, one row per requisition (one requisition fills one position)
- `data/fact_absence.csv`: 7,260 rows, one row per sickness absence spell
- `data/fact_engagement_survey.csv`: 4,948 rows, one row per anonymous survey response

Files are UTF-8 with a byte order mark, comma-separated, with a header row. Dates are ISO 8601 (YYYY-MM-DD), booleans are TRUE or FALSE and empty fields are nulls. Currency is pounds sterling (GBP).

## Data model

Relate each table on the columns below. Relationships marked inactive should be added as inactive in Power BI (use USERELATIONSHIP when you need them) to avoid ambiguous filter paths. `dim_employee[manager_employee_id]` refers to another colleague's `employee_id`: use it for a PATH() hierarchy, not as a model relationship.

- `fact_headcount_monthly.month_end_date` to `dim_date.date` (many to one, active)
- `fact_headcount_monthly.employee_id` to `dim_employee.employee_id` (many to one, active)
- `fact_headcount_monthly.location_id` to `dim_location.location_id` (many to one, active)
- `fact_headcount_monthly.job_id` to `dim_job.job_id` (many to one, active)
- `fact_recruitment.opened_date` to `dim_date.date` (many to one, active)
- `fact_recruitment.location_id` to `dim_location.location_id` (many to one, active)
- `fact_recruitment.job_id` to `dim_job.job_id` (many to one, active)
- `fact_recruitment.hired_employee_id` to `dim_employee.employee_id` (many to one, inactive)
- `fact_absence.start_date` to `dim_date.date` (many to one, active)
- `fact_absence.employee_id` to `dim_employee.employee_id` (many to one, active)
- `fact_absence.location_id` to `dim_location.location_id` (many to one, active)
- `fact_engagement_survey.wave_close_date` to `dim_date.date` (many to one, active)
- `fact_engagement_survey.location_id` to `dim_location.location_id` (many to one, active)
- `dim_job.grade_id` to `dim_grade.grade_id` (many to one, active)
- `dim_employee.location_id` to `dim_location.location_id` (many to one, inactive)
- `dim_employee.job_id` to `dim_job.job_id` (many to one, inactive)

## Licence

The simulated data in this pack is released under the Creative Commons Attribution 4.0 International licence (CC BY 4.0) for learning and portfolio use. Please credit "DataDNA December 2026 challenge (synthetic data)".
