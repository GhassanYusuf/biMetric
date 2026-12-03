<?php

namespace Tests\Feature;

use Tests\TestCase;

/** The system as an installable app (mobile-app branch, 2026-12-03). */
class InstallableAppTest extends TestCase
{
    public function test_the_service_worker_is_served_uncached_and_never_caches_the_api(): void
    {
        $res = $this->get('/sw.js')->assertOk();
        $this->assertStringContainsString('application/javascript', $res->headers->get('Content-Type'));
        $this->assertStringContainsString('no-store', $res->headers->get('Cache-Control'));
        // Rule 18: live data is never served from a cache. The worker touches only pages, assets and icons.
        $this->assertStringNotContainsString("startsWith('/api", $res->getContent());
        $this->assertStringContainsString("startsWith('/build/assets/')", $res->getContent());
    }

    public function test_the_manifest_and_its_icons_exist_and_the_shell_links_them(): void
    {
        $manifest = json_decode(file_get_contents(public_path('manifest.webmanifest')), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame('/app/', $manifest['scope']);
        $this->assertSame('standalone', $manifest['display']);
        foreach ($manifest['icons'] as $icon) {
            $this->assertFileExists(public_path(ltrim($icon['src'], '/')));
        }
        $this->assertFileExists(public_path('offline.html'));

        $this->get('/app/dashboard')->assertOk()
            ->assertSee('rel="manifest" href="/manifest.webmanifest"', false)
            ->assertSee('apple-touch-icon', false);
    }
}
