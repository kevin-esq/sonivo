
internal sealed record TestConfirmRequest(string? Email);
internal sealed record TwoFactorCodeRequest(string? Code);
internal sealed record TwoFactorChallengeRequest(string? Code, bool RememberMe = false);
internal sealed record DisableTwoFactorRequest(string? Password);
internal sealed record RegenerateRecoveryCodesRequest(string? Password);
