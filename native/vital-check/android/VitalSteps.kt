package app.fingertip.vitals

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import java.time.ZoneId
import java.time.ZonedDateTime

/** Read-only adapter for the native host. Never bind a JS interface on arbitrary URLs. */
class VitalSteps(private val context: Context) {
    val permission = HealthPermission.getReadPermission(StepsRecord::class)
    fun available() = HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE
    suspend fun todaySteps(): Long? {
        check(available()) { "Health Connect unavailable" }
        val client = HealthConnectClient.getOrCreate(context)
        check(permission in client.permissionController.getGrantedPermissions()) { "Permission required" }
        val now = ZonedDateTime.now(ZoneId.of("Asia/Kolkata"))
        val range = TimeRangeFilter.between(now.toLocalDate().atStartOfDay(now.zone).toInstant(), now.toInstant())
        // Do not label user-entered or unknown-provenance totals as device measured.
        var token: String? = null
        var found = false
        do {
            val records = client.readRecords(ReadRecordsRequest(StepsRecord::class, timeRangeFilter = range, pageToken = token))
            for (record in records.records) {
                check(record.metadata.recordingMethod == Metadata.RECORDING_METHOD_AUTOMATICALLY_RECORDED || record.metadata.recordingMethod == Metadata.RECORDING_METHOD_ACTIVELY_RECORDED) { "Non-device steps present; import unavailable" }
                found = true
            }
            token = records.pageToken
        } while (token != null)
        if (!found) return null // No data/denial is not a measured zero.
        check(permission in client.permissionController.getGrantedPermissions()) { "Permission revoked" }
        // Aggregate respects Health Connect source priority; do not sum overlapping raw records.
        return client.aggregate(AggregateRequest(metrics = setOf(StepsRecord.COUNT_TOTAL), timeRangeFilter = range))[StepsRecord.COUNT_TOTAL]
    }
    suspend fun disconnect() {
        if (available()) HealthConnectClient.getOrCreate(context).permissionController.revokeAllPermissions()
    }
}
