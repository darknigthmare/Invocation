#include "InvocationAstralLibrary.h"
#include "InvocationAstralRules.h"
#include "InvocationInventory.h"

TArray<FIntPoint> UInvocationAstralLibrary::AstralCrown(bool bReverse)
{
    const auto& Stars = Abyssarium::Astral::Stars;
    TArray<FIntPoint> Path;
    const auto Count = Stars.size();
    Path.Reserve(static_cast<int32>(Count));
    for (std::size_t I = 0; I < Count; ++I)
    {
        const auto& P = Stars[bReverse ? Count - 1 - I : I];
        Path.Emplace(P.X, P.Y);
    }
    return Path;
}

FInvocationAstralPreview UInvocationAstralLibrary::PreviewAstralDistillation(
    const UInvocationInventory* Inventory, const FString& LiquidId,
    int32 OpenMl, int32 DoseMl, const TArray<FIntPoint>& Path)
{
    FInvocationAstralPreview Output;
    if (!IsValid(Inventory))
    {
        Output.Error = TEXT("Invalid astral inventory");
        return Output;
    }

    const Abyssarium::Astral::Stock Before{
        OpenMl, Inventory->Quantity(LiquidId), Inventory->Quantity(TEXT("MIN-002"))
    };
    const auto Result = Abyssarium::Astral::Evaluate(
        TCHAR_TO_UTF8(*LiquidId), DoseMl, Path.GetData(), Path.Num(), Before);
    Output.bReady = Result.Error == nullptr;
    if (Result.Error) Output.Error = UTF8_TO_TCHAR(Result.Error);
    Output.Direction = UTF8_TO_TCHAR(Result.Direction);
    Output.Tail = UTF8_TO_TCHAR(Result.Tail);
    Output.Palette = UTF8_TO_TCHAR(Result.Palette);
    Output.Score = Result.Score;
    Output.Grade = Result.Grade;
    Output.StabilityPercent = Result.StabilityPercent;
    Output.ScalePercent = Result.ScalePercent;
    Output.Wings = Result.Wings;
    Output.OpenMlAfter = Result.After.OpenMl;
    Output.SealedAfter = Result.After.Sealed;
    Output.CrystalsAfter = Result.After.Crystals;
    return Output;
}
