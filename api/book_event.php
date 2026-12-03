<?php

header("Content-Type: application/json");

require_once "../config/database.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method."
    ]);
    exit;
}

$user_id  = intval($_POST["user_id"] ?? 0);
$event_id = intval($_POST["event_id"] ?? 0);

if ($user_id <= 0 || $event_id <= 0) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid user or event."
    ]);
    exit;
}

/* =========================================================
   GET EVENT DETAILS
========================================================= */

$eventCheck = $conn->prepare(
    "SELECT id, capacity, price, title
     FROM events
     WHERE id = ?"
);

$eventCheck->bind_param("i", $event_id);
$eventCheck->execute();

$eventResult = $eventCheck->get_result();

if ($eventResult->num_rows === 0) {
    echo json_encode([
        "success" => false,
        "message" => "Event not found."
    ]);
    exit;
}

$event = $eventResult->fetch_assoc();

$eventPrice = floatval($event["price"] ?? 0);

/* =========================================================
   CHECK EXISTING BOOKING
========================================================= */

$bookingCheck = $conn->prepare(
    "SELECT id
     FROM bookings
     WHERE user_id = ? AND event_id = ?"
);

$bookingCheck->bind_param("ii", $user_id, $event_id);
$bookingCheck->execute();

$bookingResult = $bookingCheck->get_result();

if ($bookingResult->num_rows > 0) {
    echo json_encode([
        "success" => false,
        "message" => "You have already booked this event."
    ]);
    exit;
}

/* =========================================================
   CHECK CAPACITY
========================================================= */

$countStmt = $conn->prepare(
    "SELECT COUNT(*) AS total
     FROM bookings
     WHERE event_id = ?
     AND status = 'confirmed'"
);

$countStmt->bind_param("i", $event_id);
$countStmt->execute();

$countResult = $countStmt->get_result();
$count = $countResult->fetch_assoc();

if ($count["total"] >= $event["capacity"]) {
    echo json_encode([
        "success" => false,
        "message" => "This event is fully booked."
    ]);
    exit;
}

/* =========================================================
   CHECK PAYMENT INFORMATION
========================================================= */

$paymentStatus = strtoupper(trim($_POST["payment_status"] ?? ""));

$paymentPhone = trim($_POST["payment_phone"] ?? "");

$transactionReference =
    trim($_POST["transaction_reference"] ?? "");


/* =========================================================
   PAID EVENT
========================================================= */

if ($eventPrice > 0) {

    if ($paymentStatus !== "PAID") {

        echo json_encode([
            "success" => false,
            "requires_payment" => true,
            "event_price" => $eventPrice,
            "message" => "Payment is required for this event."
        ]);

        exit;
    }

    if ($paymentPhone === "") {

        echo json_encode([
            "success" => false,
            "message" => "M-PESA phone number is required."
        ]);

        exit;
    }

    if ($transactionReference === "") {

        echo json_encode([
            "success" => false,
            "message" => "Payment transaction reference is required."
        ]);

        exit;
    }

}

/* =========================================================
   FREE EVENT
========================================================= */

if ($eventPrice <= 0) {

    $paymentStatus = "FREE";

    $paymentPhone = null;

    $transactionReference = null;

    $amountPaid = 0.00;

} else {

    $amountPaid = $eventPrice;
}

/* =========================================================
   GENERATE TICKET NUMBER
========================================================= */

$ticketNumber = "SP-" . strtoupper(substr(uniqid(), -8));

/* =========================================================
   INSERT BOOKING
========================================================= */

$stmt = $conn->prepare(
    "INSERT INTO bookings
    (
        user_id,
        event_id,
        ticket_number,
        status,
        payment_status,
        payment_phone,
        amount_paid,
        transaction_reference
    )
    VALUES (?, ?, ?, 'confirmed', ?, ?, ?, ?)"
);

$stmt->bind_param(
    "iisssds",
    $user_id,
    $event_id,
    $ticketNumber,
    $paymentStatus,
    $paymentPhone,
    $amountPaid,
    $transactionReference
);

/* =========================================================
   SAVE BOOKING
========================================================= */

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" =>
            $eventPrice > 0
                ? "Payment successful. Ticket generated."
                : "Booking successful. Free ticket generated.",

        "ticket_number" => $ticketNumber,

        "booking_id" => $stmt->insert_id,

        "payment_status" => $paymentStatus,

        "amount_paid" => $amountPaid,

        "transaction_reference" =>
            $transactionReference
    ]);

} else {

    echo json_encode([
        "success" => false,
        "message" => "Booking failed."
    ]);
}

$stmt->close();
$eventCheck->close();
$bookingCheck->close();
$countStmt->close();
$conn->close();

?>