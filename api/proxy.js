<?php
// Proxy ke https://api.cancers.dev/api — taruh satu folder dengan index.html
header('Content-Type: application/json; charset=utf-8');

$base = 'https://api.cancers.dev/api';
$p = $_GET['p'] ?? '';

// Hanya endpoint MailCancer yang diizinkan, tanpa path traversal
if (!preg_match('#^/(config|session|inboxes|check-name)([/?][A-Za-z0-9._%@=&/\-]*)?$#', $p) || strpos($p, '..') !== false) {
  http_response_code(400);
  echo json_encode(['error' => 'Path tidak valid']);
  exit;
}

$method = $_SERVER['REQUEST_METHOD'];
if (!in_array($method, ['GET', 'POST', 'DELETE'], true)) {
  http_response_code(405);
  echo json_encode(['error' => 'Method tidak diizinkan']);
  exit;
}

$headers = ['Content-Type: application/json'];
if (!empty($_SERVER['HTTP_X_SESSION_ID'])) {
  $headers[] = 'x-session-id: ' . $_SERVER['HTTP_X_SESSION_ID'];
}

$ch = curl_init($base . $p);
curl_setopt_array($ch, [
  CURLOPT_CUSTOMREQUEST  => $method,
  CURLOPT_HTTPHEADER     => $headers,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT        => 20,
]);
if ($method === 'POST') {
  $body = file_get_contents('php://input');
  curl_setopt($ch, CURLOPT_POSTFIELDS, $body === '' ? '{}' : $body);
}

$out = curl_exec($ch);
if ($out === false) {
  http_response_code(502);
  echo json_encode(['error' => 'Server API tidak bisa dihubungi']);
  exit;
}
http_response_code(curl_getinfo($ch, CURLINFO_HTTP_CODE));
echo $out;
                   
