import HealthKit

/// Read-only HealthKit adapter for the native host. No background collection.
final class VitalSteps {
    private let store = HKHealthStore()
    private let steps = HKQuantityType.quantityType(forIdentifier: .stepCount)!
    func available() -> Bool { HKHealthStore.isHealthDataAvailable() }
    func requestSteps() async throws {
        guard available() else { throw VitalError.unavailable }
        // Success means the request completed, not that read access was granted.
        try await store.requestAuthorization(toShare: [], read: [steps])
    }
    func todaySteps() async throws -> Double? {
        guard available() else { throw VitalError.unavailable }
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Asia/Kolkata")!
        let now = Date(), start = calendar.startOfDay(for: now)
        let dates = HKQuery.predicateForSamples(withStart: start, end: now, options: .strictStartDate)
        let manual = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeyWasUserEntered, allowedValues: [true])
        let predicate = NSCompoundPredicate(andPredicateWithSubpredicates: [dates, NSCompoundPredicate(notPredicateWithSubpredicate: manual)])
        return try await withCheckedThrowingContinuation { continuation in
            let query = HKStatisticsQuery(quantityType: steps, quantitySamplePredicate: predicate, options: [.cumulativeSum, .separateBySource]) { _, statistics, error in
                if let error { continuation.resume(throwing: error); return }
                // Never sum overlapping phone/watch sources. Use the largest device
                // source total; this conservative snapshot may undercount mixed devices.
                let values = statistics?.sources?.compactMap { statistics?.sumQuantity(for: $0)?.doubleValue(for: .count()) } ?? []
                // HealthKit conceals denied reads as no data. Never invent zero.
                continuation.resume(returning: values.max())
            }
            store.execute(query)
        }
    }
    // Host disconnect removes its bridge/collection state and opens Health privacy
    // guidance. HealthKit read permissions can only be revoked in system settings.
    enum VitalError: Error { case unavailable }
}
