# Salesforce Governor Limits Rules

Always design around Salesforce governor limits. These are enforced at runtime and will crash your code in production.

## Hard Rules — Never Violate

### No SOQL Inside Loops
```apex
// ❌ NEVER
for (Account acc : accounts) {
    List<Contact> contacts = [SELECT Id FROM Contact WHERE AccountId = :acc.Id];
}

// ✅ ALWAYS — bulk query outside loop
Map<Id, List<Contact>> contactMap = new Map<Id, List<Contact>>();
for (Contact c : [SELECT Id, AccountId FROM Contact WHERE AccountId IN :accountIds]) {
    if (!contactMap.containsKey(c.AccountId)) contactMap.put(c.AccountId, new List<Contact>());
    contactMap.get(c.AccountId).add(c);
}
```

### No DML Inside Loops
```apex
// ❌ NEVER
for (Account acc : accounts) {
    insert new Task(WhatId = acc.Id, Subject = 'Follow Up');
}

// ✅ ALWAYS — collect then bulk DML
List<Task> tasks = new List<Task>();
for (Account acc : accounts) {
    tasks.add(new Task(WhatId = acc.Id, Subject = 'Follow Up'));
}
insert tasks;
```

### Triggers Must Be Bulkified
Triggers always receive up to 200 records. Never assume `Trigger.new` has one record.

### No Callouts in Triggers
Use `@future(callout=true)` or `Queueable` for HTTP callouts from triggers.

## Limits Reference

| Resource | Sync Limit | Async Limit |
|----------|-----------|-------------|
| SOQL queries | 100 | 200 |
| DML statements | 150 | 150 |
| DML rows | 10,000 | 10,000 |
| CPU time | 10,000ms | 60,000ms |
| Heap size | 6MB | 12MB |
| Callouts | 100 | 100 |
| Future calls | 50 | — |
| Queueable jobs | 50 | — |

## Design Patterns for Limit Safety

- **Selector pattern**: one SOQL per object type, reused across the transaction
- **Unit of Work pattern**: collect all DML, execute once at end of transaction
- **Platform Cache**: cache expensive queries that repeat across requests
