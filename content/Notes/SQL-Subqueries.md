---
publish: true
created: 2026-12-25 12:19
modified: 2026-12-25 02:39
published: 2026-12-25T22:39:23.874Z
tags:
  - sql
  - postgres
prerequisite:
  - "[SQL-SELECT](Notes/SQL-SELECT.md)"
  - "[SQL-WHERE](Notes/SQL-WHERE.md)"
  - "[SQL-Joins](Notes/SQL-Joins.md)"
aliases:
---

# Subquery
[^1]
+ [k] Query nested inside another query (called the outer query) to produce intermediate results.
	+ [!] The result of a subquery is only available to the outer query!
## In `FROM` Clause

>[!FAQ] When to use?
> The result of the subquery is typically used as a **temporary table** by the outer query, when performing multiple complex operations together like [aggregation](SQL-GROUP%20BY%20Clause.md#Aggregations), or filtering.

```sql
SELECT column1, column2, ...
FROM (
	SELECT column FROM table1 WHERE condition
) AS alias;
```

**Scenario:** Calculate the average of the total sales per department.
**Input**: `Sales`

| **dept** | **sale_amount** |
| -------- | --------------- |
| Tech     | 1000            |
| Tech     | 2000            |
| HR       | 500             |

```sql
SELECT AVG(dept_total) as avg_department_spend
FROM (
    SELECT dept, SUM(sale_amount) as dept_total
    FROM sales
    GROUP BY dept
) AS sales_summary;
```

**Output**:

| **avg_department_spend** |
| ------------------------ |
| 1750.00                  |
## In `SELECT` Clause

```sql
SELECT column1, 
		(SELECT column FROM table1 WHERE condition) AS alias
FROM table1 ...
```

+ [!] The subquery <mark style="background: #FF5582A6;">must be scalar</mark> i.e. it must return a single value.

**Scenario:** Show each product alongside the total number of products in its category.
**Input** `products`

| **product** | **category** |
| ----------- | ------------ |
| iPhone      | Tech         |
| Galaxy      | Tech         |
| Desk        | Office       |
```sql
SELECT 
    product, 
    category,
    (SELECT COUNT(*) FROM products p2 WHERE p2.category = p1.category) as cat_count
FROM products p1;
```

**Output**:

| **product** | **category** | **cat_count** |
| ----------- | ------------ | ------------- |
| iPhone      | Tech         | 2             |
| Galaxy      | Tech         | 2             |
| Desk        | Office       | 1             |
## In `WHERE` Clause
**With comparison operators** (>, <, = <=, >=, !=)
+ [!] The subquery <mark style="background: #FF5582A6;">must be scalar</mark> i.e. it must return a single value.

```sql
SELECT column1, column2, ...
FROM table1
WHERE column = (SELECT column FROM table2 WHERE condition) ...
```

**Scenario:** Find all employees who earn more than the company average.

**Input**: `Employees` 

| **id** | **name** | **salary** |
| ------ | -------- | ---------- |
| 1      | Alice    | 90000      |
| 2      | Bob      | 60000      |
| 3      | Charlie  | 45000      |
```sql
SELECT 
	name, 
	salary
FROM employees
WHERE 
	salary > (SELECT AVG(salary) FROM employees);
```

**Output**:

| **name** | **salary** |
| -------- | ---------- |
| Alice    | 90000      |

**With logical operators** ( `IN`/ `ANY`/`ALL`)
+ [i] `ANY` = multiple `OR` conditions
+ [i] `ALL` = multiple `AND` conditions 
```sql
SELECT column1, column2, ...
FROM table1
WHERE column IN (SELECT column FROM table2 WHERE condition) ...
```

**Scenario**: Find employees who have salaries greater than the manager’s salaries
**Input** : `Employees`

| **id** | **first_name** | **last_name** | **salary** |
| ------ | -------------- | ------------- | ---------- |
| 1      | Bob            | Williams      | 45000.00   |
| 2      | Charlie        | Davis         | 55000.00   |
| 3      | David          | Jones         | 50000.00   |
| 4      | Emma           | Brown         | 48000.00   |
| 5      | Frank          | Miller        | 52000.00   |
| 6      | Grace          | Wilson        | 49000.00   |
| 7      | Harry          | Taylor        | 53000.00   |
| 8      | Ivy            | Moore         | 47000.00   |
| 9      | Jack           | Anderson      | 56000.00   |
| 10     | Kate           | Hill          | 44000.00   |
| 11     | Liam           | Clark         | 59000.00   |
| 12     | Mia            | Parker        | 42000.00   |
`Managers`

| **id** | **first_name** | **last_name** | **type** | **salary** |
| ------ | -------------- | ------------- | -------- | ---------- |
| 1      | John           | Doe           | manager  | 60000.00   |
| 2      | Jane           | Smith         | manager  | 55000.00   |
| 3      | Alice          | Johnson       | manager  | 58000.00   |

```sql
SELECT * 
FROM employees 
WHERE salary > ANY ( SELECT salary FROM managers );
```

**Scenario**: Find all employees who have salaries greater than all managers.
```sql
SELECT * 
FROM employees 
WHERE salary > ALL( select salary from managers );
```

## In `JOIN` Clause
**Scenario**: Show all customer details along with the total number of orders placed by each customer (including customers who have not placed any orders).
**Input**: `customers`

| **CustomerID** | **FirstName** | **LastName** | **Country** | **Score** |
| -------------- | ------------- | ------------ | ----------- | --------- |
| 1              | Jossef        | Goldberg     | Germany     | 350       |
| 2              | Kevin         | Brown        | USA         | 900       |
| 3              | Mary          | NULL         | USA         | 750       |
| 4              | Mark          | Schwarz      | Germany     | 500       |
| 5              | Anna          | Adams        | USA         | NULL      |
`orders`

| **OrderID** | **CustomerID** |
| ----------- | -------------- |
| 1           | 1              |
| 2           | 1              |
| 3           | 1              |
| 4           | 2              |
| 5           | 2              |
| 6           | 2              |
| 7           | 3              |
| 8           | 3              |
| 9           | 3              |
| 10          | 4              |
```sql
SELECT
    *
FROM customers c
LEFT JOIN (
    SELECT
        CustomerID,
        COUNT(*) AS TotalOrders
    FROM orders
    GROUP BY CustomerID
) o
ON c.CustomerID = o.CustomerID;
```

**Output**

| **CustomerID** | **FirstName** | **LastName** | **Country** | **Score** | **CustomerID** | **TotalOrders** |
| -------------- | ------------- | ------------ | ----------- | --------- | -------------- | --------------- |
| 1              | Jossef        | Goldberg     | Germany     | 350       | 1              | 3               |
| 2              | Kevin         | Brown        | USA         | 900       | 2              | 3               |
| 3              | Mary          | NULL         | USA         | 750       | 3              | 3               |
| 4              | Mark          | Schwarz      | Germany     | 500       | 4              | 1               |
| 5              | Anna          | Adams        | USA         | NULL      | NULL           | NULL            |
## Existence Check (`EXISTS`/ `IN`)
+ [I] Check if a related record exists in another table without performing a full `JOIN`. 
+ [*] This is often more performant when you only care if a match exists, and not the data within it.

**Scenario:** List customers who have ordered a laptop.
**Input**: `customers`

| name | phone        | id  |
| ---- | ------------ | --- |
| Joe  | 555-678-8372 | 1   |
| Ann  | 323-843-9018 | 2   |
`orders`

| id  | customer_id | product |
| --- | ----------- | ------- |
| 1   | 2           | Laptop  |

```sql
SELECT name
FROM customers c
WHERE EXISTS (
    SELECT 1 
    FROM orders o 
    WHERE product = 'Laptop'
);

-- OR
SELECT name
FROM customers c
WHERE id IN (
    SELECT customer_id
    FROM orders o 
    WHERE product = 'Laptop'
);
```

**Output**

| **name** |
| -------- |
| Ann      |
# Correlated Subquery
+ [k] Type of subquery that <mark style="background: #FF5582A6;">references the columns of the outer query</mark>, and thus <mark style="background: #FFB8EBA6;">cannot run independently of the outer query</mark>.
+ [*] It runs **once per row in the outer query's result set**, thus there is a significant performance degradation over large datasets.
## Use Cases
### Compare Rows to an Aggregate Within a Group
**Scenario**: Find films that are longer than the average length of all films with the **same rating**.
**Input**: `film`

| film_id | title            | length | rating |
| :------ | :--------------- | :----- | :----- |
| 1       | Academy Dinosaur | 86     | PG     |
| 2       | Ace Goldfinger   | 48     | G      |
| 3       | Adaptation Holes | 50     | G      |
| 4       | Affair Prejudice | 117    | G      |

```sql
SELECT film_id, title, length, rating
FROM film f
WHERE length > (
    SELECT AVG(length)
    FROM film
    WHERE rating = f.rating
);
```

**Output**:

| film_id | title            | length | rating |     |
| :------ | :--------------- | :----- | :----- | --- |
| 4       | Affair Prejudice | 117    | G      |     |
### Existence Check
**Scenario**: Find customers who have made at least one payment of more than $10.
**Input**: `customer`

| id  | name     |
| --- | -------- |
| 10  | John Doe |
| 11  | Jane Doe |
`payment`

| id  | amount |
| --- | ------ |
| 10  | 2.99   |
| 11  | 11.99  |
| 10  | 5.99   |

```sql
SELECT name
FROM customer c
WHERE EXISTS (
    SELECT 1
    FROM payment p
    WHERE p.customer_id = c.customer_id
    AND p.amount > 10
);
```

**Output**:

| name     |
| -------- |
| Jane Doe |


[^1]: [SQL Subquery (Visually Explained) \| Complete Guide with Correlated Subquery \| #SQL Course 27 - YouTube](https://www.youtube.com/watch?v=tvBp81WVrCA)
