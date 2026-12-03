<?php

header("Content-Type: application/json");

require_once "../config/database.php";

$user_id = intval($_GET["user_id"] ?? 0);

if ($user_id <= 0) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid user ID."
    ]);
    exit;
}

/* =========================================================
   GET USER BOOKINGS + EVENT + PAYMENT DETAILS
========================================================= */

$stmt = $conn->prepare("
    SELECT
        b.id,
        b.ticket_number,
        b.booking_date,
        b.status,

        b.payment_status,
        b.payment_phone,
        b.amount_paid,
        b.transaction_reference,

        e.id AS event_id,
        e.title,
        e.description,
        e.category,
        e.event_date,
        e.event_time,
        e.venue,
        e.price,
        e.event_image

    FROM bookings b

    INNER JOIN events e
        ON b.event_id = e.id

    WHERE b.user_id = ?

    ORDER BY b.booking_date DESC
");

$stmt->bind_param("i", $user_id);

$stmt->execute();

$result = $stmt->get_result();

$bookings = [];

while ($row = $result->fetch_assoc()) {

    /* Convert numeric values to proper numbers */
    $row["amount_paid"] = floatval($row["amount_paid"] ?? 0);
    $row["price"] = floatval($row["price"] ?? 0);

    $bookings[] = $row;
}

/* =========================================================
   RETURN BOOKINGS
========================================================= */

echo json_encode([
    "success" => true,
    "bookings" => $bookings
]);

$stmt->close();
$conn->close();

?>