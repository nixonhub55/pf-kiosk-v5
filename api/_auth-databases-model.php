<?php

declare(strict_types=1);

function kioskAuthDatabases(): array
{
    if (kioskConfig('DB_OWNER') === '') {
        throw new RuntimeException('Database owner is not configured.');
    }
    $statement = kioskDatabase()->prepare('SELECT profile.db_name, profile.db_description, host.hostName
        FROM v_kiosk_database_host host
        LEFT JOIN db_profile profile ON host.name = profile.db_name
        WHERE host.hostName = ?');
    $statement->execute([kioskConfig('DB_OWNER')]);
    return $statement->fetchAll();
}
