#include "InvocationCharacter.h"
#include "InvocationInventory.h"
#include "InvocationInteractable.h"
#include "Camera/CameraComponent.h"
#include "Components/InputComponent.h"
#include "Components/CapsuleComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Engine/World.h"
AInvocationCharacter::AInvocationCharacter() {
 CreateDefaultSubobject<UInvocationInventory>(TEXT("Inventory"));
 Camera=CreateDefaultSubobject<UCameraComponent>(TEXT("FirstPersonCamera"));
 Camera->SetupAttachment(GetCapsuleComponent());
 Camera->SetRelativeLocation(FVector(0,0,64));
 Camera->bUsePawnControlRotation=true;
 bUseControllerRotationYaw=true;
 GetCharacterMovement()->bOrientRotationToMovement=false;
 GetCharacterMovement()->MaxWalkSpeed=350.f;
}
void AInvocationCharacter::SetupPlayerInputComponent(UInputComponent* Input) {
 Super::SetupPlayerInputComponent(Input);
 Input->BindAxis("MoveForward",this,&AInvocationCharacter::MoveForward);
 Input->BindAxis("MoveRight",this,&AInvocationCharacter::MoveRight);
 Input->BindAxis("Turn",this,&AInvocationCharacter::Turn);
 Input->BindAxis("LookUp",this,&AInvocationCharacter::LookUp);
 Input->BindAction("Interact",IE_Pressed,this,&AInvocationCharacter::TryInteract);
 Input->BindAction("Jump",IE_Pressed,this,&ACharacter::Jump);
 Input->BindAction("Jump",IE_Released,this,&ACharacter::StopJumping);
}
void AInvocationCharacter::MoveForward(float Value) { AddMovementInput(GetActorForwardVector(),Value); }
void AInvocationCharacter::MoveRight(float Value) { AddMovementInput(GetActorRightVector(),Value); }
void AInvocationCharacter::Turn(float Value) { AddControllerYawInput(Value); }
void AInvocationCharacter::LookUp(float Value) { AddControllerPitchInput(Value); }
AActor* AInvocationCharacter::FindInteractable() const {
 if (!GetWorld() || !Camera) return nullptr;
 FHitResult Hit;
 FCollisionQueryParams Params;
 Params.AddIgnoredActor(this);
 const FVector Start=Camera->GetComponentLocation();
 if (!GetWorld()->LineTraceSingleByChannel(Hit,Start,Start+Camera->GetForwardVector()*InteractionDistance,ECC_Visibility,Params)) return nullptr;
 AActor* Actor=Hit.GetActor();
 return IsValid(Actor) && Actor->GetClass()->ImplementsInterface(UInvocationInteractable::StaticClass()) ? Actor : nullptr;
}
void AInvocationCharacter::TryInteract() {
 if (AActor* Actor=FindInteractable()) IInvocationInteractable::Execute_Interact(Actor,this);
}
