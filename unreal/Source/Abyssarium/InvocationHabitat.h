#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "InvocationTypes.h"
#include "InvocationInteractable.h"
#include "InvocationHabitat.generated.h"
class AInvocationCreature;
class UStaticMeshComponent;
UCLASS()
class ABYSSARIUM_API AInvocationHabitat : public AActor, public IInvocationInteractable {
 GENERATED_BODY()
public:
 AInvocationHabitat();
 virtual void Interact_Implementation(AActor* InstigatorActor) override;
 UFUNCTION(BlueprintImplementableEvent) void OpenHabitat(AActor* Player);
 UFUNCTION(BlueprintCallable) bool Admit(AInvocationCreature* Creature);
 UFUNCTION(BlueprintCallable) void AdvanceCycle();
 UFUNCTION(BlueprintCallable) void Care();
 UFUNCTION(BlueprintCallable) bool Harvest(AActor* Recipient);
 UPROPERTY(EditAnywhere,BlueprintReadWrite) EInvocationRig AllowedRig=EInvocationRig::Biped;
 UPROPERTY(EditAnywhere,BlueprintReadWrite) bool Powered=true;
 UPROPERTY(EditAnywhere,BlueprintReadWrite) bool Suitable=true;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) TObjectPtr<AInvocationCreature> Occupant;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly) bool Breach=false;
private:
 UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> Base;
 int32 Outage=0;
};
