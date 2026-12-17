#pragma once
#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "InvocationInventory.generated.h"
UCLASS(ClassGroup=(Invocation),meta=(BlueprintSpawnableComponent))
class ABYSSARIUM_API UInvocationInventory : public UActorComponent {
 GENERATED_BODY()
public:
 UFUNCTION(BlueprintPure) int32 Quantity(const FString& Id) const;
 UFUNCTION(BlueprintCallable) bool Add(const FString& Id,int32 Count);
 UFUNCTION(BlueprintCallable) bool TransferTo(UInvocationInventory* Target,const FString& Id,int32 Count);
 UFUNCTION(BlueprintCallable) bool Consume(const TMap<FString,int32>& Required);
 UFUNCTION(BlueprintCallable) bool Transform(const TMap<FString,int32>& Inputs,const TMap<FString,int32>& Outputs,int32 Batches);
 UFUNCTION(BlueprintPure) TMap<FString,int32> Snapshot() const { return Items; }
private:
 UPROPERTY(SaveGame) TMap<FString,int32> Items;
 bool ValidId(const FString& Id) const;
};
