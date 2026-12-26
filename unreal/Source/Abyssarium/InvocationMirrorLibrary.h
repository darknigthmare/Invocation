#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "InvocationMirrorLibrary.generated.h"

class AInvocationCreature;
class AInvocationHabitat;

UENUM(BlueprintType)
enum class EInvocationMirrorPhase : uint8 { Idle, Scan, Clear, Crossing };

UENUM(BlueprintType)
enum class EInvocationMirrorCommand : uint8 { Open, Prism, Pulse, ChooseLeft, ChooseRight, Advance, Cancel };

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationMirrorDossier
{
    GENERATED_BODY()

    UPROPERTY(BlueprintReadOnly, Category="Mirror") TObjectPtr<AInvocationCreature> Subject = nullptr;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") TObjectPtr<AInvocationHabitat> Destination = nullptr;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") FString SeedDecimal;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") EInvocationMirrorPhase Stage = EInvocationMirrorPhase::Idle;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") bool bPrism = false;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") bool bPulse = false;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 Mistakes = 0;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 Step = 0;
};

USTRUCT(BlueprintType)
struct ABYSSARIUM_API FInvocationMirrorPreview
{
    GENERATED_BODY()

    UPROPERTY(BlueprintReadOnly, Category="Mirror") FInvocationMirrorDossier After;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") FString Error;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") bool bAccepted = false;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") bool bMissed = false;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") bool bComplete = false;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 ReportSide = -1;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 TargetSymbol = -1;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 TargetBeats = -1;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 LeftSymbol = -1;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 LeftBeats = -1;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 RightSymbol = -1;
    UPROPERTY(BlueprintReadOnly, Category="Mirror") int32 RightBeats = -1;
};

UCLASS()
class ABYSSARIUM_API UInvocationMirrorLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    /** Only Open binds Subject, Destination and the full 64-bit genome seed.
     *  Advance predicts completion without moving or attaching actors. */
    UFUNCTION(BlueprintPure, Category="Invocation|Mirror")
    static FInvocationMirrorPreview PreviewMirror(
        const FInvocationMirrorDossier& Before, EInvocationMirrorCommand Action,
        AInvocationCreature* Subject, AInvocationHabitat* Destination, const FString& SeedDecimal,
        bool bPackEnabled, bool bExploring);

    /** Check the subject and destination of an ordinary transfer against the held reservation. */
    UFUNCTION(BlueprintPure, Category="Invocation|Mirror")
    static bool MirrorBlocksTransfer(
        const FInvocationMirrorDossier& Held, AInvocationCreature* Subject, AInvocationHabitat* Destination);
};
