#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "InvocationAstralLibrary.generated.h"

class UInvocationInventory;

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationAstralPreview
{
    GENERATED_BODY()

    UPROPERTY(BlueprintReadOnly, Category="Astral") bool bReady = false;
    UPROPERTY(BlueprintReadOnly, Category="Astral") FString Error;
    UPROPERTY(BlueprintReadOnly, Category="Astral") FString Direction;
    UPROPERTY(BlueprintReadOnly, Category="Astral") FString Tail;
    UPROPERTY(BlueprintReadOnly, Category="Astral") FString Palette;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 Score = 0;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 Grade = 0;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 StabilityPercent = 0;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 ScalePercent = 0;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 Wings = 0;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 OpenMlAfter = 0;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 SealedAfter = 0;
    UPROPERTY(BlueprintReadOnly, Category="Astral") int32 CrystalsAfter = 0;
};

UCLASS()
class ABYSSARIUM_API UInvocationAstralLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    /** Guided samples on the 0..1000 grid. X points right and Y points down. */
    UFUNCTION(BlueprintPure, Category="Invocation|Astral")
    static TArray<FIntPoint> AstralCrown(bool bReverse);

    /** Read-only. OpenMl belongs to LiquidId, separate from sealed inventory units. */
    UFUNCTION(BlueprintPure, Category="Invocation|Astral")
    static FInvocationAstralPreview PreviewAstralDistillation(
        const UInvocationInventory* Inventory, const FString& LiquidId,
        int32 OpenMl, int32 DoseMl, const TArray<FIntPoint>& Path);
};
