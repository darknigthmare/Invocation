#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "InvocationDreamLibrary.generated.h"

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationDreamNest
{
    GENERATED_BODY()

    // -1 empty, 0 moon, 1 sun, 2 star.
    UPROPERTY(BlueprintReadWrite, Category="Dream") int32 Kind = -1;
    UPROPERTY(BlueprintReadWrite, Category="Dream") int32 Step = 0;
};

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationDreamPreview
{
    GENERATED_BODY()

    UPROPERTY(BlueprintReadOnly, Category="Dream") bool bValid = false;
    UPROPERTY(BlueprintReadOnly, Category="Dream") FString Error;
    UPROPERTY(BlueprintReadOnly, Category="Dream") TArray<int32> Light;
    UPROPERTY(BlueprintReadOnly, Category="Dream") TArray<int32> Required;
    UPROPERTY(BlueprintReadOnly, Category="Dream") TArray<int32> StepAfterHour;
    UPROPERTY(BlueprintReadOnly, Category="Dream") TArray<int32> ShortestSequence;
    UPROPERTY(BlueprintReadOnly, Category="Dream") TArray<FString> Palettes;
};

UCLASS()
class ABYSSARIUM_API UInvocationDreamLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    /** Three ordered nests, prism from 0 to 2. Read-only, including the clock. */
    UFUNCTION(BlueprintPure, Category="Invocation|Dream")
    static FInvocationDreamPreview PreviewDream(const TArray<FInvocationDreamNest>& Nests, int32 Prism);
};
