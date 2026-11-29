<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * The staff training video (owner, 2026-11-29: "the video we created to pop up every time the user logs in").
 *
 * The file is NOT in git: it shows the system's own screens, so it lives in storage/app/private/training and is
 * placed there by hand (docs/PROJECT-STATE.md). A <video> element cannot send the bearer token, so the signed-in
 * user asks for a short-lived signed link and the player streams from that. Relative signing, because the system
 * is reached at two hosts and APP_URL can only be one of them (as for photos, config/filesystems.php).
 */
class TrainingVideoController extends Controller
{
    public const PATH = 'training/training-video.mp4';

    /** A link to the video for the signed-in user, or available: false when no video has been placed. */
    public function link(): JsonResponse
    {
        if (! Storage::disk('local')->exists(self::PATH)) {
            return ApiResponse::success(['available' => false, 'url' => null]);
        }

        $url = URL::temporarySignedRoute('api.training.video', now()->addHours(8), [], absolute: false);

        return ApiResponse::success(['available' => true, 'url' => $url]);
    }

    /** The file itself; BinaryFileResponse answers Range requests, so the player can seek. */
    public function stream(): BinaryFileResponse
    {
        abort_unless(Storage::disk('local')->exists(self::PATH), 404);

        return response()->file(Storage::disk('local')->path(self::PATH), [
            'Content-Type' => 'video/mp4',
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }
}
