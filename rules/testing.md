# Salesforce Testing Rules

## TDD for Apex

1. Write the `@isTest` class **before** implementing the class
2. Run `sf apex run test` — confirm it fails (RED)
3. Write minimal implementation to pass (GREEN)
4. Refactor — keep tests green

## Required Test Coverage

| Code Type | Minimum | Target |
|-----------|---------|--------|
| All Apex | 75% | 90%+ |
| Service classes | 90% | 100% |
| Trigger handlers | 90% | 100% |
| Batch/Schedulable | 90% | 100% |
| REST endpoints | 90% | 100% |

## Every Test Class Must Include

```apex
@isTest
private class FooServiceTest {

    // 1. TestSetup for shared data
    @TestSetup
    static void makeData() {
        Account acc = new Account(Name = 'Test Account');
        insert acc;
    }

    // 2. Happy path
    @isTest
    static void testMethod_HappyPath() {
        Account acc = [SELECT Id FROM Account LIMIT 1];
        Test.startTest();
        FooService.doSomething(acc.Id);
        Test.stopTest();
        // Assert actual result
        Account result = [SELECT Name FROM Account WHERE Id = :acc.Id];
        System.assertEquals('Expected', result.Name, 'Name should be updated');
    }

    // 3. Bulk test (200 records)
    @isTest
    static void testMethod_Bulk() {
        List<Account> accounts = new List<Account>();
        for (Integer i = 0; i < 200; i++) {
            accounts.add(new Account(Name = 'Bulk Test ' + i));
        }
        insert accounts;
        Test.startTest();
        FooService.doSomethingBulk(new Map<Id, Account>(accounts).keySet());
        Test.stopTest();
        System.assertEquals(200, [SELECT COUNT() FROM Task WHERE Subject = 'Follow Up'], 'Should create tasks for all accounts');
    }

    // 4. Null / empty input
    @isTest
    static void testMethod_NullInput() {
        Test.startTest();
        try {
            FooService.doSomething(null);
            System.assert(false, 'Should have thrown exception');
        } catch (IllegalArgumentException e) {
            System.assert(e.getMessage().contains('Id cannot be null'));
        }
        Test.stopTest();
    }

    // 5. Exception / error path
    @isTest
    static void testMethod_RecordNotFound() {
        Test.startTest();
        try {
            FooService.doSomething('001000000000001AAA'); // non-existent Id
            System.assert(false, 'Should have thrown');
        } catch (AuraHandledException e) {
            System.assertNotEquals(null, e.getMessage());
        }
        Test.stopTest();
    }
}
```

## Mocking Callouts

```apex
// In test class
@isTest
static void testCallout() {
    Test.setMock(HttpCalloutMock.class, new MyHttpMock());
    Test.startTest();
    MyService.makeCallout();
    Test.stopTest();
}

// Mock class
public class MyHttpMock implements HttpCalloutMock {
    public HTTPResponse respond(HTTPRequest req) {
        HTTPResponse res = new HTTPResponse();
        res.setBody('{"success": true}');
        res.setStatusCode(200);
        return res;
    }
}
```

## Anti-Patterns to Avoid

- `seeAllData=true` on `@isTest` — never use it
- Tests that depend on specific record IDs
- Tests without assertions (just runs, doesn't verify)
- Testing only the happy path
- Skipping bulk tests
