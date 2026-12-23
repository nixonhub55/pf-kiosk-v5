<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Models\Authentication;
use Illuminate\Http\JsonResponse;

class AuthController extends Controller
{
    public function __construct(
        private readonly Authentication $authentication,
    ) {}

    public function getDatabases(): JsonResponse
    {
        return response()->json([
            'data' => $this->authentication->get_database(),
        ]);
    }
}