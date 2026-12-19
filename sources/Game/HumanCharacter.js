import * as THREE from 'three/webgpu'
import { Game } from './Game.js'

/**
 * NEXUS HIRA - first controllable human prototype.
 * This is a procedural placeholder until the custom HIRA GLB model is ready.
 */
export class HumanCharacter
{
    constructor()
    {
        this.game = Game.getInstance()
        this.group = new THREE.Group()
        this.group.name = 'NEXUS_HIRA_PLAYER'

        const dark = new THREE.MeshStandardMaterial({ color: 0x252536, roughness: 0.82 })
        const accent = new THREE.MeshStandardMaterial({ color: 0x7b42ff, roughness: 0.45, emissive: 0x21005c })
        const skin = new THREE.MeshStandardMaterial({ color: 0xb98262, roughness: 0.9 })
        const shoe = new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.9 })

        const addPart = (geometry, material, position, name) =>
        {
            const mesh = new THREE.Mesh(geometry, material)
            mesh.position.set(...position)
            mesh.castShadow = true
            mesh.receiveShadow = true
            mesh.name = name
            this.group.add(mesh)
            return mesh
        }

        addPart(new THREE.CapsuleGeometry(0.28, 0.55, 4, 8), dark, [0, 1.15, 0], 'torso')
        addPart(new THREE.SphereGeometry(0.22, 16, 12), skin, [0, 1.82, 0], 'head')
        addPart(new THREE.BoxGeometry(0.12, 0.07, 0.025), accent, [0, 1.2, 0.285], 'HIRA chest mark')

        this.leftLeg = new THREE.Group()
        this.leftLeg.position.set(-0.13, 0.78, 0)
        this.group.add(this.leftLeg)
        const leftLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 4, 8), dark)
        leftLegMesh.position.y = -0.22
        leftLegMesh.castShadow = true
        this.leftLeg.add(leftLegMesh)
        const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.32), shoe)
        leftShoe.position.set(0, -0.49, 0.07)
        leftShoe.castShadow = true
        this.leftLeg.add(leftShoe)

        this.rightLeg = new THREE.Group()
        this.rightLeg.position.set(0.13, 0.78, 0)
        this.group.add(this.rightLeg)
        const rightLegMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 4, 8), dark)
        rightLegMesh.position.y = -0.22
        rightLegMesh.castShadow = true
        this.rightLeg.add(rightLegMesh)
        const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.32), shoe)
        rightShoe.position.set(0, -0.49, 0.07)
        rightShoe.castShadow = true
        this.rightLeg.add(rightShoe)

        this.leftArm = new THREE.Group()
        this.leftArm.position.set(-0.34, 1.42, 0)
        this.group.add(this.leftArm)
        const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.43, 4, 8), dark)
        leftArmMesh.position.y = -0.24
        leftArmMesh.castShadow = true
        this.leftArm.add(leftArmMesh)

        this.rightArm = new THREE.Group()
        this.rightArm.position.set(0.34, 1.42, 0)
        this.group.add(this.rightArm)
        const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.43, 4, 8), dark)
        rightArmMesh.position.y = -0.24
        rightArmMesh.castShadow = true
        this.rightArm.add(rightArmMesh)

        const spawn = this.game.respawns.getDefault()
        this.group.position.set(spawn.position.x + 2.2, 0, spawn.position.z)
        this.game.scene.add(this.group)

        this.velocity = new THREE.Vector3()
        this.moveDirection = new THREE.Vector3()
        this.walkTime = 0
        this.speed = 4.2

        this.game.inputs.addActions([
            { name: 'humanForward', categories: ['wandering'], keys: ['Keyboard.KeyW', 'Keyboard.ArrowUp'] },
            { name: 'humanBackward', categories: ['wandering'], keys: ['Keyboard.KeyS', 'Keyboard.ArrowDown'] },
            { name: 'humanLeft', categories: ['wandering'], keys: ['Keyboard.KeyA', 'Keyboard.ArrowLeft'] },
            { name: 'humanRight', categories: ['wandering'], keys: ['Keyboard.KeyD', 'Keyboard.ArrowRight'] },
        ])

        this.game.ticker.events.on('tick', () => this.update())
    }

    update()
    {
        const actions = this.game.inputs.actions
        const forward = Number(actions.get('humanForward')?.active || 0) - Number(actions.get('humanBackward')?.active || 0)
        const sideways = Number(actions.get('humanRight')?.active || 0) - Number(actions.get('humanLeft')?.active || 0)

        this.moveDirection.set(sideways, 0, -forward)
        const moving = this.moveDirection.lengthSq() > 0

        if(moving)
        {
            this.moveDirection.normalize()
            this.group.position.addScaledVector(this.moveDirection, this.speed * this.game.ticker.deltaScaled)
            this.group.rotation.y = Math.atan2(this.moveDirection.x, this.moveDirection.z)
            this.walkTime += this.game.ticker.deltaScaled * 9
        }

        const stride = moving ? Math.sin(this.walkTime) * 0.48 : 0
        this.leftLeg.rotation.x = stride
        this.rightLeg.rotation.x = -stride
        this.leftArm.rotation.x = -stride * 0.65
        this.rightArm.rotation.x = stride * 0.65
        this.group.position.y = moving ? Math.abs(Math.sin(this.walkTime * 2)) * 0.035 : 0
    }
}
