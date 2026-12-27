#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "InvocationInteractable.h"
#include "InvocationAltar.generated.h"
class UInvocationInventory;
class UInvocationManifestationComponent;
class UStaticMeshComponent;
USTRUCT(BlueprintType)
struct FInvocationResult {
 GENERATED_BODY()
 UPROPERTY(BlueprintReadOnly) FString ArchetypeId;
 UPROPERTY(BlueprintReadOnly) int32 Seed=0;
 UPROPERTY(BlueprintReadOnly) int32 Version=1;
};
UCLASS()
class ABYSSARIUM_API AInvocationAltar : public AActor, public IInvocationInteractable {
 GENERATED_BODY()
public:
 AInvocationAltar();
 virtual void Interact_Implementation(AActor* InstigatorActor) override;
 UFUNCTION(BlueprintCallable) bool Invoke(const FString& ArchetypeId,const TArray<FString>& Glyphs,const TMap<FString,int32>& Required,int32 Seed,FInvocationResult& Result);
 UFUNCTION(BlueprintImplementableEvent) void OpenAltar(AActor* Player);
 UFUNCTION(BlueprintImplementableEvent) void InvocationCompleted(const FInvocationResult& Result);
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) TObjectPtr<UInvocationInventory> Inventory;
 UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Invocation|Ritual")
 TObjectPtr<UInvocationManifestationComponent> Manifestation;
private:
 UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Mesh;
};
