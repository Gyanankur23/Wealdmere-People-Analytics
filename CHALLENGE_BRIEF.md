# DataDNA Challenge: Wealdmere Group People Analytics: Year-End Review

## ⚠️ Synthetic Data Notice

> This dataset is synthetic. Wealdmere Group is a fictional UK home and living retailer, and every colleague, site, survey response and figure in this dataset was simulated for a training challenge. No real employer, employee or survey is described. Town and region names are real places used for familiarity only. Pay rates are set above the published UK National Living Wage for each year, and turnover, absence, time to hire and the gender pay gap are centred on published UK benchmarks so the scale feels realistic. Do not cite these figures as evidence about any real organisation or about UK workforce trends.

Please add this short footer to your charts and report pages: "Synthetic data, DataDNA December 2026 challenge."

## 🎯 Your Role

You are a people analyst at Wealdmere Group, reporting to the People Director. It is the end of the year and the People Director wants an evidence-led review of January 2024 to September 2026 before the 2027 people plan is written. Above all, the People Director wants to know whether the Store Rota and Pay Reset worked, where the company is losing people, which recruitment channels deserve investment, and whether the gender pay gap is a fairness issue or a structure issue. Your report will be read by people who make pay, staffing and hiring decisions, so every finding needs a clear number behind it and a clear statement of how you measured it.

**Difficulty: Advanced**

## 📊 The Scenario

Did the Store Rota and Pay Reset work, where are we losing people, and what should the 2027 people plan prioritise?

Wealdmere Group is a fictional UK home and living retailer with stores across the UK, two distribution centres, a customer contact centre and a head office. In April 2025 Wealdmere introduced the Store Rota and Pay Reset for store colleagues: rotas published four weeks ahead, a guaranteed minimum of 16 contracted hours for part-time store colleagues, and store colleague pay moved above the National Living Wage uprating. Distribution centres, the contact centre and head office did not take part in the reset.

That gives you one clear change to evaluate, before and after, against sites that did not get it. Every day is labelled with a period in `dim_date[reset_period]`:

- **Pre-Reset:** 1 January 2024 to 31 March 2025
- **Transition:** April to June 2025, while the reset was rolled out
- **Post-Reset:** 1 July 2025 to 30 September 2026

### Dataset Overview

- **Scope:** 2024-01-01 to 2026-09-30 (33 months), with monthly workforce snapshots at each month end
- **Currency:** GBP
- **Dimensions:** five dimension tables
  - `dim_date`: one row per calendar day, with `year`, `quarter_label`, `quarter_of_year`, `month_number`, `month_name`, `year_month`, `month_end_date`, `is_month_end`, `uk_financial_year`, `day_of_week`, `is_weekday` and `reset_period`
  - `dim_location`: one row per site, with `site_code`, `site_name`, `site_type` (Store, Distribution Centre, Contact Centre, Head Office), `region`, `store_format`, `planned_headcount` and `opened_date`
  - `dim_grade`: one row per grade, G1 (entry) to G8 (Chief Executive), with the pay band minimum and maximum for each pay year
  - `dim_job`: one row per job, with `job_title`, `job_family`, `grade_id` and `is_manager`
  - `dim_employee`: one row per colleague employed at any time in the window, with `gender`, `age_band_at_hire`, `contract_type`, `employment_type`, `work_pattern`, `shift`, `hire_date`, `termination_date`, `leaver_type`, `leaver_reason`, `recruitment_source`, `manager_employee_id`, `location_id` and `job_id`
- **Facts:** four fact tables
  - `fact_headcount_monthly`: one row per colleague per calendar month in which the colleague was employed on at least one day (the monthly snapshot)
  - `fact_recruitment`: one row per requisition (one requisition fills one position)
  - `fact_absence`: one row per sickness absence spell
  - `fact_engagement_survey`: one row per anonymous survey response, in three waves (October 2024, October 2025 and June 2026)

Row counts for every table are in `README.md`.

### How the Tables Relate

`dim_date` relates on its `date` column, and every date column in the fact tables relates to it. Add these relationships (all many to one):

- `fact_headcount_monthly.month_end_date` to `dim_date.date` (active)
- `fact_headcount_monthly.employee_id` to `dim_employee.employee_id` (active)
- `fact_headcount_monthly.location_id` to `dim_location.location_id` (active)
- `fact_headcount_monthly.job_id` to `dim_job.job_id` (active)
- `fact_recruitment.opened_date` to `dim_date.date` (active)
- `fact_recruitment.location_id` to `dim_location.location_id` (active)
- `fact_recruitment.job_id` to `dim_job.job_id` (active)
- `fact_recruitment.hired_employee_id` to `dim_employee.employee_id` (inactive)
- `fact_absence.start_date` to `dim_date.date` (active)
- `fact_absence.employee_id` to `dim_employee.employee_id` (active)
- `fact_absence.location_id` to `dim_location.location_id` (active)
- `fact_engagement_survey.wave_close_date` to `dim_date.date` (active)
- `fact_engagement_survey.location_id` to `dim_location.location_id` (active)
- `dim_job.grade_id` to `dim_grade.grade_id` (active)
- `dim_employee.location_id` to `dim_location.location_id` (inactive)
- `dim_employee.job_id` to `dim_job.job_id` (inactive)

Keep the inactive relationships **inactive**. `dim_employee` carries each colleague's site and job at their latest record only; making those paths active would give the fact tables two routes to `dim_location` and `dim_job` and make the model ambiguous. Use `USERELATIONSHIP` when you need one of them, for example to slice `fact_recruitment` by the colleague who filled the post.

`dim_employee[manager_employee_id]` is a **self-reference**: it holds the `employee_id` of the colleague's line manager at their latest record, and is empty only for the Chief Executive. Use it with `PATH()` to build a management hierarchy, not as a model relationship. For the manager in a given month, use `fact_headcount_monthly[manager_employee_id]`.

The engagement survey has **no employee identifier**: it relates only to `dim_date` and `dim_location`.

### Key Columns

`fact_headcount_monthly` (monthly snapshot):

- `headcount_flag`: TRUE if the colleague was employed on the last day of the month; use it to count month-end headcount
- `location_id`, `job_id`, `shift`, `age_band`, `tenure_months`: the colleague's site, job, shift, age band and completed months of service at month end (or on the last day employed, for leavers)
- `contracted_hours_per_week`, `fte`, `base_salary_fte`, `hourly_rate`: contracted hours and base pay, excluding shift premiums and bonus
- `available_working_days`: working days the colleague was contracted for in the month; the denominator for absence rates
- `performance_rating`, `manager_employee_id`: latest annual rating and line manager at month end. When a manager post is vacant, the team reports to the next manager up until the post is filled, so some managers briefly show large teams

`fact_recruitment`: `recruitment_source` (Internal means filled by an existing colleague), `opened_date`, `filled_date`, `days_to_fill`, `status` (Filled, Offer Accepted, Open, Cancelled) and the funnel counts `applications`, `screened`, `interviewed`, `offers` and `offers_accepted`.

`fact_absence`: `start_date`, `end_date`, `duration_working_days`, `working_days_lost` (duration x FTE), `absence_reason`, `shift`, `is_long_term` and `is_open`.

`fact_engagement_survey`: `survey_wave`, `survey_group`, `tenure_band`, `enps_score` (0 to 10) and five statements scored 1 to 5 (`q_rota_hours`, `q_fair_pay`, `q_career`, `q_manager`, `q_wellbeing`).

## 🔍 Analysis Areas

Each area below tells you where to look and which cut to start from. It does not tell you what you will find or how big it is: finding the pattern and measuring it is the challenge.

1. **Did the Store Rota and Pay Reset work?**
Compare voluntary turnover in stores before and after the Store Rota and Pay Reset with the sites that did not take part. Compare the reasons store colleagues gave for leaving before and after the reset. In this scenario, track store eNPS across the survey waves, then compare each store's eNPS with its turnover in the six months after the survey. Look store by store as well as in total.

2. **Where are we losing people?**
Look at how long voluntary leavers had been with Wealdmere, and compare first-year resignations by recruitment source. In this scenario, compare voluntary turnover by age band.

3. **Which recruitment channels should we invest in?**
Compare time to fill by job family, and offer acceptance by recruitment source.

4. **Sickness absence**
Compare sickness absence rates across sites and shifts, and by quarter of the year.

5. **Is the gender pay gap a fairness issue or a structure issue?**
In this scenario, calculate the median gender pay gap, then compare men and women within the same grade and look at who works in each grade and shift.

6. **What should the 2027 people plan prioritise?**
Bring the areas together into a short list of priorities for the People Director, each backed by a measured finding.

Not every column moves with the reset, and not every pair of columns is related. If you test for a pattern and do not find one, saying so clearly, with the cut you used, is a valid finding.

## ❓ Guiding Questions

Use these questions to structure your analysis. They are starting points: feel free to explore further.

### The Reset

- How did annualised voluntary turnover in stores change from the Pre-Reset period to the Post-Reset period, and how did the change compare with the distribution centres and the contact centre?
- Did every store move in the same direction and by a similar amount?
- Which leaving reasons were most common among store colleagues before the reset, and which after it?
- In this scenario, how did store eNPS change between the survey waves, and how is a store's eNPS related to its voluntary turnover over the following six months?

### Losing People

- What share of voluntary leavers left within their first year?
- In this scenario, which recruitment sources have the highest and lowest first-year resignation rates, and how far apart are they?
- In this scenario, which age band has the highest voluntary turnover, and by how much?

### Recruitment

- Which job families take longest and shortest to fill, measured by the median?
- Which external recruitment source has the highest offer acceptance rate?

### Absence

- Which site type and shift has the highest sickness absence rate, and how does each compare with the company rate?
- Which quarter of the year has the highest absence rate?

### Pay

- In this scenario, what is the median gender pay gap in base hourly pay at a single month-end snapshot?
- In this scenario, how large is the gap between men and women within the same grade?
- In this scenario, how does the gender mix differ by grade and by site type, and how does that explain the company gap?

## 📥 Loading the Data

- **Switch off auto-detected relationships before you load.** In Power BI Desktop, go to File > Options and settings > Options > Current file > Data Load and clear "Autodetect new relationships after data is loaded". If you have already loaded the tables, delete the relationships Power BI created. Then create the relationships exactly as listed in "How the Tables Relate". Auto-detection gets this model wrong: it makes `fact_headcount_monthly` and `fact_absence` to `dim_employee` inactive, makes `dim_employee` to `dim_location` and `dim_job` active, and creates no date relationships, so the leaver measure in the Technical Hints, which uses `RELATED`, fails.
- **Set two label columns to Text.** Get Data (Text/CSV) reads `dim_date[year_month]` and `fact_engagement_survey[survey_wave]` as dates, because their values look like year and month labels. In Power Query, change the type of both columns to Text before you load. When Power Query asks "Change Column Type", choose **Replace current**, not "Add new step", so the change is made inside the existing Changed Type step. Adding a new step turns the already-converted dates into date text, which loses labels such as "October 2024", and filters on those labels then match nothing. If you want them in time order on a chart, sort `year_month` by `month_end_date`, and sort `survey_wave` by `wave_close_date` (optional).

## 🛠️ Technical Hints

- **There is no leaver flag.** Turnover is built from the data, by design. A colleague's leaving row is their `fact_headcount_monthly` row for the month that contains their `termination_date` (`month_end_date = EOMONTH(termination_date, 0)`). Count leaving rows where `dim_employee[leaver_type]` is Voluntary, divide by average month-end headcount, and annualise:

```dax
Vol Leavers =
CALCULATE (
    COUNTROWS ( fact_headcount_monthly ),
    FILTER (
        fact_headcount_monthly,
        fact_headcount_monthly[month_end_date]
            = EOMONTH ( RELATED ( dim_employee[termination_date] ), 0 )
    ),
    dim_employee[leaver_type] = "Voluntary"
)

Month End Headcount Rows =
CALCULATE ( COUNTROWS ( fact_headcount_monthly ), fact_headcount_monthly[headcount_flag] = TRUE () )

Vol Turnover Annualised = DIVIDE ( [Vol Leavers], [Month End Headcount Rows] ) * 12
```

  `Month End Headcount Rows` adds up headcount across the months in your filter, so dividing by it gives leavers per colleague-month, and multiplying by 12 gives an annual rate. Multiply by 100 for a percentage.

- **Snapshots are not additive over time.** Headcount is a month-end position. Count it for one month (or average it across months); never add month-end headcounts together and call the total "headcount". Always filter `headcount_flag = TRUE` for month-end headcount, because the leaving month is also a row.
- **Use the monthly row, not the employee row, for "who and where".** `dim_employee` holds each colleague's site, job and shift at their latest record and their age band at hire. For turnover by site, shift or age band, slice by `dim_location` (through `fact_headcount_monthly[location_id]`) and by `fact_headcount_monthly[age_band]`, so leavers and the headcount they are divided by sit in the same group.
- **Before and after.** Compare `Pre-Reset` with `Post-Reset` and leave out the `Transition` quarter. Compare the change in stores with the change at the sites that did not take part (`site_type` Distribution Centre and Contact Centre), not only the store figures on their own.
- **First-year leavers.** `DATEDIFF ( hire_date, termination_date, DAY )` in `dim_employee` gives length of service at exit. To compare recruitment sources fairly, use a hire cohort whose whole first year falls inside the window (hired by 30 September 2025), so recent hires have had a full year to leave.
- **Absence rate** is days lost over days available: `DIVIDE ( SUM ( fact_absence[working_days_lost] ), SUM ( fact_headcount_monthly[available_working_days] ) )`. For day and night shifts, filter each table by its own `shift` column in the same measure; the two shift columns are not related to each other. `dim_date[quarter_of_year]` compares the same quarter across years.
- **Time to fill** is skewed: use the median of `days_to_fill`, not the mean. Use requisitions with status Filled or Offer Accepted, and leave out `Internal` when comparing external recruitment channels. Offer acceptance is `SUM ( offers_accepted )` over `SUM ( offers )`.
- **The gender pay gap** is measured at a single point in time: pick one month-end snapshot (for example April 2026, `month_end_date` = 2026-04-30) with `headcount_flag = TRUE`, then compare the median `hourly_rate` of men and women. `hourly_rate` is base pay only (no shift premiums), so this is not the statutory calculation; say so in your method notes. A matrix of `dim_grade[grade_code]` against `dim_employee[gender]` shows the within-grade picture.
- **eNPS** is the percentage of responses scoring 9 or 10 minus the percentage scoring 0 to 6, on `fact_engagement_survey[enps_score]`. It is a score between minus 100 and 100, not an average of the 0 to 10 scale.
- **Survey anonymity.** The engagement survey is anonymous: it holds no employee identifier. Report site-level results only where a site has at least 10 responses in that wave, and do not combine site with tenure band below that threshold.
- **Hierarchy.** `PATH ( dim_employee[employee_id], dim_employee[manager_employee_id] )` builds each colleague's management chain up to the Chief Executive; `PATHITEM` and `PATHLENGTH` give levels and depth.
- **State your cut.** For every number you report, say which measure, filter and period produced it, so a reader can reproduce it.

## 💡 Impact & Purpose

Your analysis should help the People Director:

- Decide whether the Store Rota and Pay Reset should be kept, changed or extended to other sites
- See where in the employee lifecycle the company loses people, and which recruitment channels bring people who stay
- Plan for sickness absence where it is highest
- Explain the gender pay gap accurately, and know what would and would not close it
- Set the priorities for the 2027 people plan

## 📋 Deliverables

Create a professional analytical report that includes:

- **Executive summary:** three to five key findings, each with the number you measured, and a headline recommendation for the People Director
- **Detailed analysis:** visualisations covering the reset, turnover and early leavers, recruitment, absence and the pay gap, each labelled with the synthetic data footer
- **Method notes:** the measures, filters and periods behind each headline number, including how you calculated turnover without a leaver flag and which snapshot you used for the pay gap
- **Actionable insights:** recommendations framed for this scenario, with caveats where the data cannot show a cause

## 📁 Data Dictionary

See `docs/DATA_DICTIONARY.md` for full column-level documentation of all tables, including units, allowed values and the leaver reasons for each leaver type.

## 🚀 Getting Started

- **Build the model first:** load the nine tables, create the relationships above and keep the three inactive ones inactive
- **Check the snapshot:** count month-end headcount by `year_month` and `site_type` with `headcount_flag = TRUE` before anything else
- **Write the turnover measure:** add the leaver and turnover measures from the Technical Hints before you build visuals
- **Start with the reset:** a line chart of store and non-store voluntary turnover by `year_month`, with `reset_period` alongside, shows the shape of the change
- **Quantify, then narrate:** measure each pattern, record the cut you used, then build your story for the People Director

---
