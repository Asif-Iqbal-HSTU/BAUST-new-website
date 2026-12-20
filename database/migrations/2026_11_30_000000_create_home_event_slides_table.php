<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Home page "Important Events" slides, managed by the super admin and the PRO in
 * Admin > Home Page Events. Starts with the seven slides that were hard-coded in
 * VCMessage.tsx, so the home page looks the same.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('home_event_slides', function (Blueprint $table) {
            $table->id();
            $table->string('image');
            $table->string('title');
            $table->string('date_label')->nullable();   // shown as written, e.g. "August 2026"
            $table->string('category')->nullable();
            $table->string('badge_color', 20)->default('emerald');
            $table->string('description', 500)->nullable();
            $table->string('link')->nullable();
            $table->unsignedInteger('order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        $now = now();
        foreach ([
            ['image' => '/images/sliders/admission-winter-2027.jpg', 'title' => 'Admission Open For Winter 2027', 'date_label' => 'August 2026', 'category' => 'Admission Notice', 'badge_color' => 'emerald', 'description' => 'Applications are open for undergraduate & graduate programs with merit scholarships.', 'link' => '/admission/apply-online-instruction'],
            ['image' => '/images/sliders/19th-academic-council.jpeg', 'title' => '19th Academic Council Meeting', 'date_label' => 'August 2026', 'category' => 'Academic Council', 'badge_color' => 'blue', 'description' => 'Deliberating on academic curricula, educational policies, and institutional standards.', 'link' => '/administration/regulatory-bodies/academic-council'],
            ['image' => '/images/sliders/15th-disciplinary-committee.jpeg', 'title' => '15th Disciplinary Committee Meeting', 'date_label' => 'July 2026', 'category' => 'Disciplinary Committee', 'badge_color' => 'slate', 'description' => 'Convened at BAUST conference room presided over by the Honourable Vice Chancellor.', 'link' => '/administration/regulatory-bodies/discipline-committee'],
            ['image' => '/images/sliders/25th-finance-committee.jpeg', 'title' => '25th Finance Committee Meeting', 'date_label' => 'June 2026', 'category' => 'Finance Committee', 'badge_color' => 'amber', 'description' => 'Reviewing institutional budget allocations, development funds, and financial planning.', 'link' => '/administration/regulatory-bodies/finance-committee'],
            ['image' => '/images/sliders/goc-visit.jpg', 'title' => 'GOC, 66 Infantry Division Visits BAUST', 'date_label' => 'April 2026', 'category' => 'Patronage & Visit', 'badge_color' => 'green', 'description' => 'Area Commander, Rangpur Area reviews university development, laboratories, and campus facilities.', 'link' => '/about/brief-history'],
            ['image' => '/images/sliders/pohela-boishakh.jpeg', 'title' => 'Pohela Boishakh 1433 Celebration', 'date_label' => 'April 2026', 'category' => 'Cultural Festival', 'badge_color' => 'rose', 'description' => 'Traditional Bengali New Year cultural festivities, music, and colorful celebrations.', 'link' => '/facilities'],
            ['image' => '/images/sliders/11th-raising-day.jpeg', 'title' => '11th Raising Day of BAUST', 'date_label' => 'February 2026', 'category' => 'University Heritage', 'badge_color' => 'indigo', 'description' => 'Commemorating the founding anniversary and institutional milestones of BAUST Saidpur.', 'link' => '/about/brief-history'],
        ] as $i => $slide) {
            DB::table('home_event_slides')->insert($slide + ['order' => $i, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('home_event_slides');
    }
};
