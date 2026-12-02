<?php

switch ($_SERVER['REQUEST_METHOD']) {
    case 'OPTIONS':
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Methods: POST');
        header('Access-Control-Allow-Headers: content-type');
        exit;

    case 'POST':
        header('Access-Control-Allow-Origin: *');

        $json = file_get_contents('php://input');
        $params = json_decode($json);

        $email = isset($params->email) ? filter_var($params->email, FILTER_SANITIZE_EMAIL) : '';
        $name = isset($params->name) ? htmlspecialchars($params->name, ENT_QUOTES, 'UTF-8') : '';
        $message = isset($params->message) ? htmlspecialchars($params->message, ENT_QUOTES, 'UTF-8') : '';

        $recipient = 'annehalip@gmail.com';
        $subject = "Contact From <$email>";
        $body = "From: " . $name . "<br><br>" . nl2br($message);

        $headers = array();
        $headers[] = 'MIME-Version: 1.0';
        $headers[] = 'Content-type: text/html; charset=utf-8';
        $headers[] = "From: noreply@annemarie-halip.de";
        $headers[] = "Reply-To: $email";

        mail($recipient, $subject, $body, implode("\r\n", $headers));
        break;

    default:
        header('Allow: POST', true, 405);
        exit;
}
