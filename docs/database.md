# База данных

СУБД: SQLite. Схема описана в [`src/db/schema.sql`](../src/db/schema.sql) и применяется при каждом запуске
(`CREATE TABLE IF NOT EXISTS`).

## Схема

```mermaid
erDiagram
    departments ||--o{ employees : "работает в"
    positions   ||--o{ employees : "занимает"

    departments {
        INTEGER id PK
        TEXT name UK
    }
    positions {
        INTEGER id PK
        TEXT name UK
    }
    employees {
        INTEGER id PK
        TEXT last_name
        TEXT first_name
        TEXT middle_name
        TEXT full_name_lower
        TEXT birth_date
        TEXT passport UK
        TEXT phone
        TEXT email
        TEXT address
        INTEGER department_id FK
        INTEGER position_id FK
        REAL salary
        TEXT hire_date
        INTEGER is_fired
        TEXT fired_date
        TEXT created_at
        TEXT updated_at
    }
```

## Решения

- **Отделы и должности вынесены в справочники.** Так названия не дублируются в каждой строке сотрудника,
  фильтрация идет по числовому ключу, а опечатки в названиях исключены.
- **ФИО хранится тремя полями** (`last_name`, `first_name`, `middle_name`), а для поиска есть
  служебное поле `full_name_lower` — ФИО в нижнем регистре и с «ё» → «е». Оператор `LIKE` в SQLite
  не умеет сравнивать кириллицу без учета регистра, поэтому нормализация выполняется приложением.
- **Паспорт и телефон хранятся «чистыми» цифрами** (`4509123456`, `79161234567`), а маски применяются
  только при вводе и отображении. Паспорт уникален: нельзя завести двух сотрудников с одним документом.
- **Даты хранятся строками ISO `YYYY-MM-DD`**, так их удобно сравнивать и сортировать.
- **Увольнение — это флаг, а не удаление.** `is_fired = 1` и `fired_date` фиксируют факт и дату;
  строка остается в таблице. Для уволенных сотрудников сервер отклоняет изменения данных.
- **Зарплата** хранится числом с копейками, на уровне БД запрещены отрицательные значения.
