# Salesforce Coding Standards

## Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Apex Class | PascalCase | `AccountService` |
| Test Class | PascalCase + Test | `AccountServiceTest` |
| Trigger | Object + Trigger | `AccountTrigger` |
| Trigger Handler | Object + TriggerHandler | `AccountTriggerHandler` |
| LWC Component | camelCase | `accountCard` |
| Custom Object | PascalCase + `__c` | `Invoice__c` |
| Custom Field | PascalCase + `__c` | `Discount_Amount__c` |
| Custom Metadata | PascalCase + `__mdt` | `AppConfig__mdt` |

## Apex Standards

### Trigger Handler Pattern (mandatory)
Triggers contain zero logic — all logic in handler class:
```apex
// AccountTrigger.trigger
trigger AccountTrigger on Account (before insert, before update, after insert) {
    AccountTriggerHandler handler = new AccountTriggerHandler();
    if (Trigger.isBefore) {
        if (Trigger.isInsert) handler.onBeforeInsert(Trigger.new);
        if (Trigger.isUpdate) handler.onBeforeUpdate(Trigger.new, Trigger.oldMap);
    }
    if (Trigger.isAfter) {
        if (Trigger.isInsert) handler.onAfterInsert(Trigger.new);
    }
}
```

### Service Layer
Business logic lives in service classes, not triggers or controllers:
```
AccountTrigger → AccountTriggerHandler → AccountService → AccountSelector
```

### One Trigger Per Object
Never create multiple triggers on the same object.

### Sharing Keywords (mandatory)
Every Apex class must declare a sharing keyword:
- `with sharing` — default for all classes
- `without sharing` — only when required, with a comment explaining why
- `inherited sharing` — for service classes called from both contexts

## LWC Standards

- Use `@wire` for read operations, imperative for mutations
- Always handle the `error` property from wire adapters
- Use `lwc:if` / `lwc:elseif` / `lwc:else` (API v59+ — not deprecated `if:true`)
- No business logic in LWC — call Apex `@AuraEnabled` methods
- Dispatch custom events for parent-child communication (never direct parent access)

## Testing Standards

- Test class naming: `[ClassName]Test`
- Use `@TestSetup` for shared test data
- Always use `Test.startTest()` / `Test.stopTest()` for async operations
- Test bulk scenarios (200 records)
- Test positive, negative, and edge cases
- Minimum 75% coverage — target 90%+
