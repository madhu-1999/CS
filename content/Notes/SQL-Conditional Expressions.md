---
publish: true
created: 2026-12-24 09:52
modified: 2026-12-25 02:42
published: 2026-12-25T22:42:13.926Z
tags:
  - sql
  - postgres
prerequisite:
  - "[SQL-GROUP BY Clause](Notes/SQL-GROUP%20BY%20Clause.md)"
aliases:
---

# `CASE` 
[^1]
+ [k] Use to add conditional logic to queries.
Similar to an `If/Else` expression, returning result when the first matching condition is found.

+ [?] When to use `CASE`?
Use when you want to <mark style="background: #FF5582A6;">derive new columns</mark> for analytics.

## Syntax

```sql
SELECT
	CASE WHEN condition THEN result
	[WHEN ...]
	[ELSE result]
	END
FROM table_name;
```

>[!WARNING] If the `ELSE` clause is omitted and no condition is met, it returns a `NULL`.

## Use Cases
### Categorizing Data
<u><b>Scenario</b></u> : __E-commerce Shipping Urgency__
Imagine you are running a logistics report. You have a `shipments` table, and you need to flag orders based on how long they've been sitting in the warehouse.
- If the order is over **5 days old**, it’s a `CRITICAL` delay.    
- If it's between **3 and 5 days**, it's a `WARNING`.   
- Otherwise, it's `ON TRACK`.

**Sample Data**: `shipments`

| **order_id** | **destination** | **days_in_transit** |
| ------------ | --------------- | ------------------- |
| 5001         | New York        | 6                   |
| 5002         | Los Angeles     | 4                   |
| 5003         | Chicago         | 1                   |
| 5004         | Miami           | 10                  |

**Output**:

| **order_id** | **destination** | **days_in_transit** | **shipping_status** |
| ------------ | --------------- | ------------------- | ------------------- |
| 5004         | Miami           | 10                  | CRITICAL            |
| 5001         | New York        | 6                   | CRITICAL            |
| 5002         | Los Angeles     | 4                   | WARNING             |
| 5003         | Chicago         | 1                   | ON TRACK            |

```sql
SELECT 
	*,
	(
		CASE WHEN days_in_transit > 5 THEN 'CRITICAL'
			WHEN days_in_transit BETWEEN 3 AND 5 THEN 'WARNING'
			ELSE 'ON_TRACK'
			END
	) AS shipping_status
FROM shipments
ORDER BY days_in_transit DESC;
```
### Pivot Data (Turn Rows into Columns)
<u><b>Scenario</b></u> : __Monthly Sales Report__
Imagine you have a simple list of sales transactions, and you want to see the total sales per `office_location` for Jan and Feb as **columns** rather than a long list of rows.

**Sample data**: `sales_records`

| **office_location** | **sale_month** | **amount** |
| ------------------- | -------------- | ---------- |
| London              | Jan            | 5000       |
| London              | Feb            | 3000       |
| New York            | Jan            | 7000       |
| New York            | Feb            | 8500       |
| London              | Jan            | 2000       |
**Output**:

| **office_location** | **january_sales** | **february_sales** | **total_annual** |
| ------------------- | ----------------- | ------------------ | ---------------- |
| **London**          | 7000              | 3000               | 10000            |
| **New York**        | 7000              | 8500               | 15500            |

```sql
SELECT 
    office_location,
    SUM(CASE WHEN sale_month = 'Jan' THEN amount ELSE 0 END) AS january_sales,
    SUM(CASE WHEN sale_month = 'Feb' THEN amount ELSE 0 END) AS february_sales,
    SUM(amount) AS total_annual
FROM sales_records
GROUP BY office_location;
```

### Conditional Aggregation
+ [I] Flag rows that meet a condition (such as `1` vs. `0`) and [aggregate](SQL-GROUP%20BY%20Clause.md#Aggregations) only that subset of data.

<u><b>Scenario</b></u>: __Customer Support Ticket Audit__
Imagine you are managing a support team. You have a table of tickets, and you want to see how many were **Resolved**, **Pending**, or **Escalated** for each agent.

**Sample data**: `support_tickets`

| **agent_name** | **status** | **priority** |
| -------------- | ---------- | ------------ |
| Sarah          | Resolved   | Low          |
| Mike           | Pending    | High         |
| Sarah          | Escalated  | High         |
| Mike           | Resolved   | Medium       |
| Sarah          | Resolved   | Medium       |
| Sarah          | Pending    | Low          |
**Output**:

| **agent_name** | **resolved_count ** | **pending_count ** | **escalated_count ** | **total_tickets** |
| -------------- | ------------------- | ------------------ | -------------------- | ----------------- |
| **Sarah**      | 2                   | 1                  | 1                    | 4                 |
| **Mike**       | 1                   | 1                  | 0                    | 2                 |

[^~note]
```sql
SELECT 
    agent_name,
    COUNT(CASE WHEN status = 'Resolved' THEN 1 ELSE NULL END) AS resolved_count,
    COUNT(CASE WHEN status = 'Pending' THEN 1 ELSE NULL END) AS pending_count,
    COUNT(CASE WHEN status = 'Escalated' THEN 1 ELSE NULL END) AS escalated_count,
    COUNT(*) AS total_tickets
FROM support_tickets
GROUP BY agent_name;
```
### Non Alphabetical Order Sorting
<u><b>Scenario</b></u>: __Project Management Priorities__
Imagine you have a table called `tasks`. If you sort by the `Priority` column alphabetically, **"High"** would come after **"Critical,"** but **"Low"** would incorrectly appear before **"Medium."**
We want to force this specific logical order:
1. **Critical** (Most Urgent)
2. **High**
3. **Medium**
4. **Low** (Least Urgent)

**Sample data**: `tasks`

| **TaskID** | **TaskName**     | **Priority** |
| ---------- | ---------------- | ------------ |
| 101        | Server Migration | Medium       |
| 102        | Fix Login Bug    | Critical     |
| 103        | Update Docs      | Low          |
| 104        | Security Patch   | High         |

**Output**:

| **TaskID** | **TaskName**     | **Priority** |
| ---------- | ---------------- | ------------ |
| 102        | Fix Login Bug    | **Critical** |
| 104        | Security Patch   | **High**     |
| 101        | Server Migration | **Medium**   |
| 103        | Update Docs      | **Low**      |

```sql
SELECT TaskID, TaskName, Priority
FROM Tasks
ORDER BY 
    CASE Priority
        WHEN 'Critical' THEN 1
        WHEN 'High'     THEN 2
        WHEN 'Medium'   THEN 3
        WHEN 'Low'      THEN 4
        ELSE 5 -- Handles any unexpected values
    END ASC;
```
### Handling `NULLs`
+ [I] Replace `NULL` values with a default value (such as `0` or `n/a`) so calculations and averages aren't skewed.
<u><b>Scenario</b></u>: Suppose you have a `products` table where some products have active discounts while others do not (denoted by `NULL`), and you want to find the total average discount across all products.

**Sample data**: `products`

|**ProductID**|**ProductName**|**Discount**|
|---|---|---|
|101|Laptop|15|
|102|Mouse|`NULL`|
|103|Keyboard|5|
|104|Monitor|`NULL`|
**Output**:

| **ProductID** | **ProductName** | **AvgDiscountWithZero** |
| ------------- | --------------- | ----------------------- |
| 101           | Laptop          | 5                       |
| 102           | Mouse           | 5                       |
| 103           | Keyboard        | 5                       |
| 104           | Monitor         | 5                       |

```sql
SELECT
    ProductID,
    ProductName,
    AVG(
        CASE
            WHEN Discount IS NULL THEN 0
            ELSE Discount
        END
    ) OVER () AS AvgDiscountWithZero
FROM Products;
```
# `COALESCE`
[^2]
+ [k] It returns the <mark style="background: #FF5582A6;">first <b>non-null</b> value</mark> from a list of expressions. 
+ [!] If all values are `NULL`, it returns `NULL`.
The arguments must all be convertible to a common datatype, which will be the type of the result

+ [?] When to use?
Use to handle `NULL` values or for complex fallback logic.
## Syntax
```sql
--This returns `description` if it is not null, otherwise `short_description` if it is not null, otherwise `(none)`.
SELECT COALESCE(description, short_description, '(none)') ...
```
## Use Cases
### Replacing `NULL` Values
**Scenario**: You are building a profile page. Some users haven't filled out their "Bio" or "Middle Name." Instead of showing a blank space or the word "null," you want to show a friendly placeholder.

**Sample Data**: `users`

| user_id | first_name | middle_name | last_name |     |
| :------ | :--------- | :---------- | :-------- | --- |
| 1       | Jane       | NULL        | Smith     |     |
| 2       | Bob        | Ray         | Jones     |     |

**Output**:

| first_name | middle_name | last_name |
| ---------- | ----------- | --------- |
| Jane       | N/A         | Smith     |
| Bob        | Ray         | Jones     |

```sql
SELECT 
    first_name,
    COALESCE(middle_name, 'N/A') AS middle_name,
    last_name
FROM users;
```
### Fetching by Priority
**Scenario:** A CRM system stores multiple ways to reach a customer: `work_phone`, `cell_phone`, and `home_phone`. You want to pull the "best" available number, prioritizing the cellphone first, then work, then home.

**Sample data**: `customers`

| customer | cell_phone | work_phone | home_phone |     |
| :------- | :--------- | :--------- | :--------- | --- |
| Alice    | NULL       | 555-0102   | 555-0103   |     |
| Bryan    | 555-7777   | 555-8888   | NULL       |     |
| Chloe    | NULL       | NULL       | 555-9999   |     |

**Output**:

| customer | primary_contact |
| -------- | --------------- |
| Alice    | 555-01012       |
| Bryan    | 555-7777        |
| Chloe    | 555-9999        |

```sql
SELECT 
    customer,
    COALESCE(cell_phone, work_phone, home_phone, 'No Number Found') AS primary_contact
FROM customers;
```
### Handling Math With `NULLs`
**Scenario:** You are calculating total compensation (`salary` + `bonus`). In SQL, `5000 + NULL` results in `NULL`. To fix this, you treat a missing bonus as $0.

**Sample data**: `employees`

| employee | salary | bonus |
| :------- | :----- | :---- |
| Sarah    | 90000  | 5000  |
| Dave     | 85000  | NULL  |

**Output**:

| employee | total_pay |
| -------- | --------- |
| Sarah    | 95000     |
| Dave     | 85000     |

```sql
SELECT 
    employee,
    salary + COALESCE(bonus, 0) AS total_pay
FROM employees;
```
### Complex Fallback Logic
<u><b>Scenario</b></u>: Suppose you have a `products` table with product names and descriptions. We need to display data according to gthe given requirements:
1. If the length of the `description` is less than 60, then display the `description`.
- Otherwise, check if the length of the `product_name` is less than 20. If it is, we display the `product_name`
- Otherwise, display `product` literal.

**Sample data**: `products`

| `product_name`         | `description`                                                     |
| ---------------------- | ----------------------------------------------------------------- |
| ADATA ASU800SS-128GT-C | Series:Ultimate SU800,Type:SSD,Capacity:128GB,Cache:N/A           |
| ADATA ASU800SS-512GT-C | Series:Ultimate SU800,Type:SSD,Capacity:512GB,Cache:N/A           |
| AMD 100-5056062        | Chipset:Vega Frontier Edition Liquid,Memory:16GBCore Clock:1.5GHz |
| AMD 100-505989         | Chipset:FirePro W9100,Memory:32GBCore Clock:930MHz                |
**Output**:

| `product_name`         | `description`                                                     | `product_name_or_description`                      |
| ---------------------- | ----------------------------------------------------------------- | -------------------------------------------------- |
| ADATA ASU800SS-128GT-C | Series:Ultimate SU800,Type:SSD,Capacity:128GB,Cache:N/A           | product                                            |
| ADATA ASU800SS-512GT-C | Series:Ultimate SU800,Type:SSD,Capacity:512GB,Cache:N/A           | product                                            |
| AMD 100-5056062        | Chipset:Vega Frontier Edition Liquid,Memory:16GBCore Clock:1.5GHz | product                                            |
| AMD 100-505989         | Chipset:FirePro W9100,Memory:32GBCore Clock:930MHz                | Chipset:FirePro W9100,Memory:32GBCore Clock:930MHz |

```sql
SELECT DISTINCT
   product_name,
   description,
   COALESCE(
      CASE 
         WHEN LENGTH(description) > 50
         THEN NULL
         ELSE description
      END,
   CASE 
      WHEN LENGTH(product_name) > 14
      THEN NULL
      ELSE product_name
   END,
'product') AS product_name_or_description
FROM products
ORDER BY product_name
```
# `NULLIF`
[^3]
+ [k] It compares two values, if they are the <mark style="background: #FF5582A6;">same it returns <code>NULL</code> else</mark> it returns the <mark style="background: #FF5582A6;">first value</mark>.

+ [?] When to use?
+ When you want to replace a value with `NULL` .
+ When you want to hide certain results
## Syntax

```sql
NULLIF(value1, value2)
```
## Use Cases
### Prevent Division by Zero
**Scenario:** You are calculating a success rate or ratio. If the denominator is `0`, SQL will throw an error and stop the entire query. By turning `0` into `NULL`, the result of the division becomes `NULL` instead of a crash.

**Sample data**:

| campaign    | clicks | impressions |
| :---------- | :----- | :---------- |
| Summer_Sale | 50     | 1000        |
| New_Draft   | 0      | 0           |
**Output**:

| campaign    | click_through_rate |
| ----------- | ------------------ |
| Summer_Sale | 0.05               |
| New_Draft   | NULL               |

```sql
SELECT 
    campaign,
    clicks / NULLIF(impressions, 0) AS click_through_rate
FROM ads;
```
### Make Empty Strings NULL
**Scenario:** A web form sends empty strings (`''`) to your database instead of proper `NULL` values. This makes `IS NULL` checks fail. You want to treat those empty strings as true `NULLs`.

**Sample data**:

| user_id | phone_number |
| :------ | :----------- |
| 1       | '555-1234'   |
| 2       | ''           |
**Output**:

| user_id | cleaned_phone |
| ------- | ------------- |
| 1       | 555-1234      |
| 2       | NULL          |


```sql
SELECT 
    user_id,
    NULLIF(phone_number, '') AS cleaned_phone
FROM users;
```
# `GREATEST/LEAST`
+ [k] Select the max/min value from a list of columns or expressions.
+ Unlike `MAX()/MIN()` it works **horizontally** across a row.
## Use Cases
### Find Max/Min in a Row
**Scenario:** You have a table that tracks different types of activity (last login, last post, last profile edit). You want to find the most recent time the user was active in _any_ capacity.

**Sample data**:

| user_id | last_login | last_post  | last_edit  |
| :------ | :--------- | :--------- | :--------- |
| 1       | 2024-01-01 | 2024-02-15 | 2023-12-20 |
| 2       | 2024-03-10 | NULL       | 2024-03-12 |
**Output**:

| user_id | most_recent_activity |
| ------- | -------------------- |
| 1       | 2024-02-15           |
| 2       | 2024-03-12           |

```sql
SELECT 
    user_id,
    GREATEST(last_login, last_post, last_edit) AS most_recent_activity
FROM user_activity;
```
### Enforce Floor/Ceil Value
**Scenario:** You are running a promotion where products are 50% off, but you have a rule that no product can ever be sold for less than $5.00 (the floor).

**Sample data**:

| product        | original_price | promo_price (50%) |
| :------------- | :------------- | :---------------- |
| Premium Widget | 20.00          | 10.00             |
| Cheap Bolt     | 8.00           | 4.00              |

**Output**:

| product        | final_price |
| -------------- | ----------- |
| Premium Widget | 10.00       |
| Cheap Bolt     | 5.00        |

```sql
SELECT 
    product,
    GREATEST(original_price * 0.5, 5.00) AS final_price
FROM products;
```

[^1]: [SQL CASE WHEN Statement (Visually Explained) \| #SQL Course 20 - YouTube](https://www.youtube.com/watch?v=GHPHZ8XJxeg)

[^2]: [How to Use the COALESCE() Function in SQL (With Examples) \| DataCamp](https://www.datacamp.com/tutorial/coalesce-sql-function)

[^3]: [Medium](https://medium.com/@islamrwashdeh/sql-nullif-function-3608ef5d1660)

[^~note]: We return `NULL` if condition fails, since `COUNT()` counts only non-null values. Thus, if a row fails the condition, it is skipped during counting.