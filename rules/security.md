# Salesforce Security Rules

## Non-Negotiable Rules

### 1. Always Use `with sharing`
Every Apex class must use `with sharing` unless there is a documented business reason.

### 2. Enforce FLS and CRUD
Before DML: check `isCreateable()` / `isUpdateable()` / `isDeletable()`
Before SOQL display: use `Security.stripInaccessible()` for fields shown in UI

### 3. No Dynamic SOQL with Raw User Input
```apex
// ❌ SOQL injection vulnerability
Database.query('SELECT Id FROM Account WHERE Name = \'' + userInput + '\'');

// ✅ Bind variable (safest)
Database.query('SELECT Id FROM Account WHERE Name = :userInput');

// ✅ Escaped (when bind not possible)
Database.query('SELECT Id FROM Account WHERE Name = \'' + String.escapeSingleQuotes(userInput) + '\'');
```

### 4. No Hardcoded IDs
```apex
// ❌ Hardcoded ID — breaks in every org
if (acc.RecordTypeId == '0121000000XXXXXX') { }

// ✅ Resolved at runtime
Id rtId = Schema.SObjectType.Account.getRecordTypeInfosByDeveloperName()
    .get('Partner').getRecordTypeId();
```

### 5. No Credentials in Code
Store API keys, passwords, and tokens in:
- Named Credentials (for callouts)
- Custom Settings (for config values)
- Protected Custom Metadata (for deployment-safe config)

Never in: Apex string literals, Custom Labels (visible to all), or hardcoded anywhere.

## OWASP Top Issues for Salesforce

| Issue | Prevention |
|-------|-----------|
| SOQL Injection | Bind variables, `escapeSingleQuotes` |
| Broken Access Control | `with sharing`, FLS checks |
| Sensitive Data Exposure | No PII in debug logs, Named Credentials |
| Insecure Direct Object Reference | Validate record ownership before DML |
| XSS in LWC | Never use `lwc:innerHTML` with user data |
