<#
.SYNOPSIS
Jembatan Sinkronisasi antara GENILANGIT_HRIS.accdb (Microsoft Access) dan Website/Supabase.

.EXAMPLE
.\sync_access.ps1 -Action ExportJson
.\sync_access.ps1 -Action PushToSupabase -SupabaseUrl "https://xxx.supabase.co" -SupabaseKey "eyJ..."
#>
param(
    [ValidateSet("ExportJson", "PushToSupabase", "ImportJsonToAccess")]
    [string]$Action = "ExportJson",

    [string]$AccdbPath = (Join-Path (Split-Path $PSScriptRoot -Parent | Split-Path -Parent) "GENILANGIT_HRIS.accdb"),
    [string]$JsonPath = (Join-Path $PSScriptRoot "genilangit_accdb_sync.json"),
    [string]$SupabaseUrl = $env:NEXT_PUBLIC_SUPABASE_URL,
    [string]$SupabaseKey = $env:NEXT_PUBLIC_SUPABASE_ANON_KEY
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Get-SafeString {
    param($Value, [string]$Fallback = "")
    if ($null -eq $Value) { return $Fallback }
    $str = [string]$Value
    if ([string]::IsNullOrEmpty($str)) { return $Fallback }
    return $str
}

function Open-AccessConnection {
    param([string]$Path)
    if (-not (Test-Path $Path)) {
        throw "File Microsoft Access tidak ditemukan di: $Path"
    }
    foreach ($provider in @("Microsoft.ACE.OLEDB.16.0", "Microsoft.ACE.OLEDB.12.0")) {
        try {
            $conn = New-Object System.Data.OleDb.OleDbConnection("Provider=$provider;Data Source=$Path;")
            $conn.Open()
            return $conn
        } catch {
            continue
        }
    }
    throw "Driver Microsoft Access Database Engine (ACE OLEDB 12.0/16.0) tidak tersedia di Windows ini."
}

function Read-AccessTable {
    param($Conn, [string]$TableName)
    $cmd = $Conn.CreateCommand()
    $cmd.CommandText = "SELECT * FROM [$TableName]"
    $adapter = New-Object System.Data.OleDb.OleDbDataAdapter($cmd)
    $dt = New-Object System.Data.DataTable
    [void]$adapter.Fill($dt)
    $rows = @()
    foreach ($row in $dt.Rows) {
        $item = [ordered]@{}
        foreach ($col in $dt.Columns) {
            $val = $row[$col.ColumnName]
            if ($val -is [DBNull]) {
                $item[$col.ColumnName] = $null
            } elseif ($val -is [DateTime]) {
                if ($col.ColumnName -like "Jam_*") {
                    $item[$col.ColumnName] = $val.ToString("HH:mm")
                } else {
                    $item[$col.ColumnName] = $val.ToString("yyyy-MM-dd")
                }
            } else {
                $item[$col.ColumnName] = $val
            }
        }
        $rows += $item
    }
    return $rows
}

function Convert-AccessToNormalizedPayload {
    param($RawDump)

    $jabatan = @($RawDump.tbl_Jabatan | ForEach-Object {
        [ordered]@{
            id        = [int]$_.ID_Jabatan
            nama      = [string]$_.Nama_Jabatan
            deskripsi = Get-SafeString $_.Deskripsi_Jabatan ""
        }
    })

    $shift = @($RawDump.tbl_Shift | ForEach-Object {
        [ordered]@{
            id      = [int]$_.ID_Shift
            nama    = [string]$_.Nama_Shift
            mulai   = [string]$_.Jam_Mulai
            selesai = [string]$_.Jam_Selesai
        }
    })

    $tugas = @($RawDump.tbl_Tugas | ForEach-Object {
        [ordered]@{
            id        = [int]$_.ID_Tugas
            nama      = [string]$_.Nama_Tugas
            deskripsi = Get-SafeString $_.Deskripsi_Tugas ""
            prioritas = [string]$_.Prioritas
        }
    })

    $petugas = @($RawDump.tbl_Petugas | ForEach-Object {
        [ordered]@{
            id        = [int]$_.ID_Petugas
            nama      = [string]$_.Nama_Petugas
            jk        = [string]$_.Jenis_Kelamin
            jabatanId = [int]$_.ID_Jabatan
            hp        = Get-SafeString $_.No_HP "-"
            tgl       = [string]$_.Tanggal_Bergabung
            alamat    = Get-SafeString $_.Alamat "-"
            status    = [string]$_.Status_Petugas
        }
    })

    $jadwal = @($RawDump.tbl_Jadwal | ForEach-Object {
        [ordered]@{
            id        = [int]$_.ID_Jadwal
            petugasId = [int]$_.ID_Petugas
            shiftId   = [int]$_.ID_Shift
            tanggal   = [string]$_.Tanggal_Kerja
            ket       = Get-SafeString $_.Keterangan ""
        }
    })

    $absensi = @($RawDump.tbl_Absensi | ForEach-Object {
        [ordered]@{
            id       = [int]$_.ID_Absensi
            jadwalId = [int]$_.ID_Jadwal
            masuk    = Get-SafeString $_.Jam_Masuk ""
            keluar   = Get-SafeString $_.Jam_Keluar ""
            status   = [string]$_.Status_Absensi
            ket      = Get-SafeString $_.Keterangan ""
        }
    })

    $penugasan = @($RawDump.tbl_Penugasan | ForEach-Object {
        [ordered]@{
            id        = [int]$_.ID_Penugasan
            petugasId = [int]$_.ID_Petugas
            tugasId   = [int]$_.ID_Tugas
            tanggal   = [string]$_.Tanggal_Penugasan
            status    = [string]$_.Status_Pengerjaan
            ket       = Get-SafeString $_.Keterangan ""
        }
    })

    return [ordered]@{
        source     = "GENILANGIT_HRIS.accdb"
        exportedAt = (Get-Date).ToString("o")
        data       = [ordered]@{
            jabatan   = $jabatan
            shift     = $shift
            tugas     = $tugas
            petugas   = $petugas
            jadwal    = $jadwal
            absensi   = $absensi
            penugasan = $penugasan
        }
    }
}

$conn = Open-AccessConnection -Path $AccdbPath

try {
    if ($Action -eq "ExportJson" -or $Action -eq "PushToSupabase") {
        $raw = [ordered]@{
            tbl_Jabatan   = Read-AccessTable -Conn $conn -TableName "tbl_Jabatan"
            tbl_Shift     = Read-AccessTable -Conn $conn -TableName "tbl_Shift"
            tbl_Tugas     = Read-AccessTable -Conn $conn -TableName "tbl_Tugas"
            tbl_Petugas   = Read-AccessTable -Conn $conn -TableName "tbl_Petugas"
            tbl_Jadwal    = Read-AccessTable -Conn $conn -TableName "tbl_Jadwal"
            tbl_Absensi   = Read-AccessTable -Conn $conn -TableName "tbl_Absensi"
            tbl_Penugasan = Read-AccessTable -Conn $conn -TableName "tbl_Penugasan"
        }

        $payload = Convert-AccessToNormalizedPayload -RawDump $raw

        if ($Action -eq "ExportJson") {
            $payload | ConvertTo-Json -Depth 6 | Out-File -FilePath $JsonPath -Encoding utf8
            Write-Output "Ekspor berhasil: $JsonPath"
            Write-Output "Silakan unggah file ini di menu 'Panduan & Sinkron Access' pada website."
        } else {
            if ([string]::IsNullOrWhiteSpace($SupabaseUrl) -or [string]::IsNullOrWhiteSpace($SupabaseKey)) {
                throw "SupabaseUrl dan SupabaseKey wajib diisi untuk PushToSupabase."
            }
            $headers = @{
                "apikey"        = $SupabaseKey
                "Authorization" = "Bearer $SupabaseKey"
                "Content-Type"  = "application/json"
                "Prefer"        = "resolution=merge-duplicates"
            }

            $tablesToPush = @(
                @{ name = "jabatan"; rows = $payload.data.jabatan },
                @{ name = "shift"; rows = @($payload.data.shift | ForEach-Object { @{ id = $_.id; nama = $_.nama; jam_mulai = $_.mulai; jam_selesai = $_.selesai } }) },
                @{ name = "tugas"; rows = $payload.data.tugas },
                @{ name = "petugas"; rows = @($payload.data.petugas | ForEach-Object { @{ id = $_.id; nama = $_.nama; jenis_kelamin = $_.jk; jabatan_id = $_.jabatanId; no_hp = $_.hp; tanggal_bergabung = $_.tgl; alamat = $_.alamat; status = $_.status } }) },
                @{ name = "jadwal"; rows = @($payload.data.jadwal | ForEach-Object { @{ id = $_.id; petugas_id = $_.petugasId; shift_id = $_.shiftId; tanggal_kerja = $_.tanggal; keterangan = $_.ket } }) },
                @{ name = "absensi"; rows = @($payload.data.absensi | ForEach-Object { @{ id = $_.id; jadwal_id = $_.jadwalId; jam_masuk = $(if ($_.masuk) { $_.masuk } else { $null }); jam_keluar = $(if ($_.keluar) { $_.keluar } else { $null }); status = $_.status; keterangan = $_.ket } }) },
                @{ name = "penugasan"; rows = @($payload.data.penugasan | ForEach-Object { @{ id = $_.id; petugas_id = $_.petugasId; tugas_id = $_.tugasId; tanggal = $_.tanggal; status = $_.status; catatan = $_.ket } }) }
            )

            foreach ($t in $tablesToPush) {
                if ($t.rows.Count -eq 0) { continue }
                $uri = "$($SupabaseUrl.TrimEnd('/'))/rest/v1/$($t.name)"
                $body = $t.rows | ConvertTo-Json -Depth 4
                if ($t.rows.Count -eq 1) { $body = "[$body]" }
                Invoke-RestMethod -Uri $uri -Method Post -Headers $headers -Body $body | Out-Null
                Write-Output "Synced table $($t.name): $($t.rows.Count) baris"
            }
            Write-Output "Sinkronisasi Access -> Supabase selesai."
        }
    } elseif ($Action -eq "ImportJsonToAccess") {
        if (-not (Test-Path $JsonPath)) {
            throw "File JSON tidak ditemukan: $JsonPath"
        }
        $json = Get-Content $JsonPath -Raw | ConvertFrom-Json
        $data = if ($json.PSObject.Properties["data"]) { $json.data } else { $json }

        $tx = $conn.BeginTransaction()
        try {
            foreach ($tbl in @("tbl_Absensi", "tbl_Penugasan", "tbl_Jadwal", "tbl_Petugas", "tbl_Tugas", "tbl_Shift", "tbl_Jabatan")) {
                $del = $conn.CreateCommand()
                $del.Transaction = $tx
                $del.CommandText = "DELETE FROM [$tbl]"
                [void]$del.ExecuteNonQuery()
            }

            foreach ($row in $data.jabatan) {
                $c = $conn.CreateCommand(); $c.Transaction = $tx
                $c.CommandText = "INSERT INTO tbl_Jabatan (ID_Jabatan, Nama_Jabatan, Deskripsi_Jabatan) VALUES (?, ?, ?)"
                [void]$c.Parameters.AddWithValue("@p1", [int]$row.id)
                [void]$c.Parameters.AddWithValue("@p2", [string]$row.nama)
                [void]$c.Parameters.AddWithValue("@p3", (Get-SafeString $row.deskripsi ""))
                [void]$c.ExecuteNonQuery()
            }

            foreach ($row in $data.shift) {
                $c = $conn.CreateCommand(); $c.Transaction = $tx
                $c.CommandText = "INSERT INTO tbl_Shift (ID_Shift, Nama_Shift, Jam_Mulai, Jam_Selesai) VALUES (?, ?, ?, ?)"
                [void]$c.Parameters.AddWithValue("@p1", [int]$row.id)
                [void]$c.Parameters.AddWithValue("@p2", [string]$row.nama)
                [void]$c.Parameters.AddWithValue("@p3", [DateTime]::ParseExact($row.mulai, "HH:mm", $null))
                [void]$c.Parameters.AddWithValue("@p4", [DateTime]::ParseExact($row.selesai, "HH:mm", $null))
                [void]$c.ExecuteNonQuery()
            }

            foreach ($row in $data.tugas) {
                $c = $conn.CreateCommand(); $c.Transaction = $tx
                $c.CommandText = "INSERT INTO tbl_Tugas (ID_Tugas, Nama_Tugas, Deskripsi_Tugas, Prioritas) VALUES (?, ?, ?, ?)"
                [void]$c.Parameters.AddWithValue("@p1", [int]$row.id)
                [void]$c.Parameters.AddWithValue("@p2", [string]$row.nama)
                [void]$c.Parameters.AddWithValue("@p3", (Get-SafeString $row.deskripsi ""))
                [void]$c.Parameters.AddWithValue("@p4", [string]$row.prioritas)
                [void]$c.ExecuteNonQuery()
            }

            foreach ($row in $data.petugas) {
                $c = $conn.CreateCommand(); $c.Transaction = $tx
                $c.CommandText = "INSERT INTO tbl_Petugas (ID_Petugas, Nama_Petugas, Jenis_Kelamin, ID_Jabatan, No_HP, Tanggal_Bergabung, Alamat, Status_Petugas) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
                [void]$c.Parameters.AddWithValue("@p1", [int]$row.id)
                [void]$c.Parameters.AddWithValue("@p2", [string]$row.nama)
                [void]$c.Parameters.AddWithValue("@p3", [string]$row.jk)
                [void]$c.Parameters.AddWithValue("@p4", [int]$row.jabatanId)
                [void]$c.Parameters.AddWithValue("@p5", (Get-SafeString $row.hp "-"))
                [void]$c.Parameters.AddWithValue("@p6", [DateTime]::Parse($row.tgl))
                [void]$c.Parameters.AddWithValue("@p7", (Get-SafeString $row.alamat "-"))
                [void]$c.Parameters.AddWithValue("@p8", [string]$row.status)
                [void]$c.ExecuteNonQuery()
            }

            foreach ($row in $data.jadwal) {
                $c = $conn.CreateCommand(); $c.Transaction = $tx
                $c.CommandText = "INSERT INTO tbl_Jadwal (ID_Jadwal, ID_Petugas, ID_Shift, Tanggal_Kerja, Keterangan) VALUES (?, ?, ?, ?, ?)"
                [void]$c.Parameters.AddWithValue("@p1", [int]$row.id)
                [void]$c.Parameters.AddWithValue("@p2", [int]$row.petugasId)
                [void]$c.Parameters.AddWithValue("@p3", [int]$row.shiftId)
                [void]$c.Parameters.AddWithValue("@p4", [DateTime]::Parse($row.tanggal))
                [void]$c.Parameters.AddWithValue("@p5", (Get-SafeString $row.ket ""))
                [void]$c.ExecuteNonQuery()
            }

            foreach ($row in $data.absensi) {
                $c = $conn.CreateCommand(); $c.Transaction = $tx
                $c.CommandText = "INSERT INTO tbl_Absensi (ID_Absensi, ID_Jadwal, Jam_Masuk, Jam_Keluar, Status_Absensi, Keterangan) VALUES (?, ?, ?, ?, ?, ?)"
                [void]$c.Parameters.AddWithValue("@p1", [int]$row.id)
                [void]$c.Parameters.AddWithValue("@p2", [int]$row.jadwalId)
                if ([string]::IsNullOrWhiteSpace($row.masuk)) {
                    [void]$c.Parameters.AddWithValue("@p3", [DBNull]::Value)
                } else {
                    [void]$c.Parameters.AddWithValue("@p3", [DateTime]::ParseExact($row.masuk.Substring(0, 5), "HH:mm", $null))
                }
                if ([string]::IsNullOrWhiteSpace($row.keluar)) {
                    [void]$c.Parameters.AddWithValue("@p4", [DBNull]::Value)
                } else {
                    [void]$c.Parameters.AddWithValue("@p4", [DateTime]::ParseExact($row.keluar.Substring(0, 5), "HH:mm", $null))
                }
                [void]$c.Parameters.AddWithValue("@p5", [string]$row.status)
                [void]$c.Parameters.AddWithValue("@p6", (Get-SafeString $row.ket ""))
                [void]$c.ExecuteNonQuery()
            }

            foreach ($row in $data.penugasan) {
                $c = $conn.CreateCommand(); $c.Transaction = $tx
                $c.CommandText = "INSERT INTO tbl_Penugasan (ID_Penugasan, ID_Petugas, ID_Tugas, Tanggal_Penugasan, Status_Pengerjaan, Keterangan) VALUES (?, ?, ?, ?, ?, ?)"
                [void]$c.Parameters.AddWithValue("@p1", [int]$row.id)
                [void]$c.Parameters.AddWithValue("@p2", [int]$row.petugasId)
                [void]$c.Parameters.AddWithValue("@p3", [int]$row.tugasId)
                [void]$c.Parameters.AddWithValue("@p4", [DateTime]::Parse($row.tanggal))
                [void]$c.Parameters.AddWithValue("@p5", [string]$row.status)
                [void]$c.Parameters.AddWithValue("@p6", (Get-SafeString $row.ket ""))
                [void]$c.ExecuteNonQuery()
            }

            $tx.Commit()
            Write-Output "Impor JSON ke GENILANGIT_HRIS.accdb berhasil!"
        } catch {
            $tx.Rollback()
            throw
        }
    }
} finally {
    $conn.Close()
}
