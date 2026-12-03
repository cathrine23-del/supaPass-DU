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


/* =========================================
   GET FORM DATA
========================================= */

$organizer_id   = intval($_POST["organizer_id"] ?? 0);
$school_faculty = trim($_POST["school_faculty"] ?? "");
$event_type     = trim($_POST["event_type"] ?? "");
$title          = trim($_POST["title"] ?? "");
$description    = trim($_POST["description"] ?? "");
$category       = trim($_POST["category"] ?? "");
$event_date     = $_POST["event_date"] ?? "";
$event_time     = $_POST["event_time"] ?? "";
$venue          = trim($_POST["venue"] ?? "");
$capacity       = intval($_POST["capacity"] ?? 0);

/*
   Price is allowed to be 0 because
   0 means the event is FREE.
*/
$price = floatval($_POST["price"] ?? 0);


/* =========================================
   VALIDATION
========================================= */

if (
    $organizer_id <= 0 ||
    $school_faculty === "" ||
    $event_type === "" ||
    $title === "" ||
    $description === "" ||
    $category === "" ||
    $event_date === "" ||
    $event_time === "" ||
    $venue === "" ||
    $capacity <= 0 ||
    $price < 0
) {
    echo json_encode([
        "success" => false,
        "message" => "Please fill in all event details correctly."
    ]);
    exit;
}


/* =========================================
   HANDLE EVENT IMAGE
========================================= */

$eventImagePath = null;

if (
    isset($_FILES["event_image"]) &&
    $_FILES["event_image"]["error"] !== UPLOAD_ERR_NO_FILE
) {

    /* Check for upload errors */

    if ($_FILES["event_image"]["error"] !== UPLOAD_ERR_OK) {

        echo json_encode([
            "success" => false,
            "message" => "There was a problem uploading the event banner."
        ]);

        exit;
    }


    /* Maximum file size: 5 MB */

    $maxFileSize = 5 * 1024 * 1024;

    if ($_FILES["event_image"]["size"] > $maxFileSize) {

        echo json_encode([
            "success" => false,
            "message" => "Event banner must be smaller than 5 MB."
        ]);

        exit;
    }


    /* Check MIME type */

    $allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    $fileInfo = finfo_open(FILEINFO_MIME_TYPE);

    $mimeType = finfo_file(
        $fileInfo,
        $_FILES["event_image"]["tmp_name"]
    );

    finfo_close($fileInfo);

    if (!in_array($mimeType, $allowedTypes, true)) {

        echo json_encode([
            "success" => false,
            "message" => "Invalid image type. Use JPG, PNG or WEBP."
        ]);

        exit;
    }


    /* Get extension */

    $extension = strtolower(
        pathinfo(
            $_FILES["event_image"]["name"],
            PATHINFO_EXTENSION
        )
    );


    /* Generate a unique filename */

    $fileName =
        "event_" .
        time() .
        "_" .
        uniqid() .
        "." .
        $extension;


    /*
       Save inside:
       SupaPass-DU/assets/events/
    */

    $uploadDirectory =
        dirname(__DIR__) .
        "/assets/events/";


    /* Create directory if it does not exist */

    if (!is_dir($uploadDirectory)) {

        if (!mkdir($uploadDirectory, 0755, true)) {

            echo json_encode([
                "success" => false,
                "message" => "Could not create the event image folder."
            ]);

            exit;
        }
    }


    $targetPath = $uploadDirectory . $fileName;


    /* Move uploaded image */

    if (!move_uploaded_file(
        $_FILES["event_image"]["tmp_name"],
        $targetPath
    )) {

        echo json_encode([
            "success" => false,
            "message" => "Could not save the event banner."
        ]);

        exit;
    }


    /*
       This is the path stored in the database.
    */

    $eventImagePath =
        "assets/events/" . $fileName;
}


/* =========================================
   INSERT EVENT
========================================= */

$stmt = $conn->prepare(
    "INSERT INTO events
    (
        organizer_id,
        school_faculty,
        event_type,
        title,
        description,
        category,
        event_date,
        event_time,
        venue,
        capacity,
        price,
        event_image
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
);


/*
   Types:
   i = integer
   s = string
   d = decimal/double
*/

$stmt->bind_param(
    "issssssssids",
    $organizer_id,
    $school_faculty,
    $event_type,
    $title,
    $description,
    $category,
    $event_date,
    $event_time,
    $venue,
    $capacity,
    $price,
    $eventImagePath
);


/* =========================================
   EXECUTE
========================================= */

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Event created successfully.",
        "event_id" => $stmt->insert_id,
        "event_image" => $eventImagePath
    ]);

} else {

    /*
       If the database insert fails after
       the image was uploaded, remove the
       unused image file.
    */

    if ($eventImagePath !== null) {

        $uploadedFile =
            dirname(__DIR__) . "/" . $eventImagePath;

        if (file_exists($uploadedFile)) {
            unlink($uploadedFile);
        }
    }

    echo json_encode([
        "success" => false,
        "message" => "Failed to create event."
    ]);
}


$stmt->close();
$conn->close();

?>